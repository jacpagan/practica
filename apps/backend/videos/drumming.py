"""Experimental instrument ingestion. No client can promote data to validated."""

import hashlib
import json
import math
from datetime import timedelta
from io import BytesIO

from django.conf import settings
from django.db import IntegrityError, transaction
from django.http import Http404
from django.utils import timezone
from rest_framework import serializers, status, viewsets
from rest_framework.permissions import IsAuthenticated
from rest_framework.exceptions import APIException
from rest_framework.parsers import JSONParser
from rest_framework.response import Response

from videos.models import DrummingMeasurement, Session


class CaptureTooLarge(APIException):
    status_code = 413
    default_detail = 'Measurement uploads are limited to 8 MiB.'


class CaptureJSONParser(JSONParser):
    def parse(self, stream, media_type=None, parser_context=None):
        limit = 8 * 1024 * 1024
        body = stream.read(limit + 1)
        if len(body) > limit:
            raise CaptureTooLarge()
        return super().parse(BytesIO(body), media_type, parser_context)


class FiniteFloat(serializers.FloatField):
    def to_internal_value(self, data):
        value = super().to_internal_value(data)
        if not math.isfinite(value):
            self.fail('invalid')
        return value


class ObservationSerializer(serializers.Serializer):
    t_seconds = FiniteFloat(min_value=0)
    hand = serializers.ChoiceField(choices=['left', 'right', 'unknown'])
    x = FiniteFloat(min_value=0, max_value=1, allow_null=True, default=None)
    y = FiniteFloat(min_value=0, max_value=1, allow_null=True, default=None)
    confidence = FiniteFloat(min_value=0, max_value=1, allow_null=True, default=None)
    missing_reason = serializers.CharField(max_length=160, allow_blank=True, allow_null=True, default='')
    provenance = serializers.ChoiceField(choices=['observed', 'inferred'], default='inferred')
    height_inches = FiniteFloat(allow_null=True, default=None)
    uncertainty_inches = FiniteFloat(min_value=0, allow_null=True, default=None)

    def validate(self, attrs):
        if (attrs['x'] is None) != (attrs['y'] is None):
            raise serializers.ValidationError('Both image coordinates must be present or absent.')
        if attrs['x'] is None and not attrs['missing_reason']:
            raise serializers.ValidationError('Missing observations require a reason.')
        if attrs['height_inches'] is not None or attrs['uncertainty_inches'] is not None:
            raise serializers.ValidationError('Physical height is unavailable until independent validation.')
        return attrs


class StrikeSerializer(serializers.Serializer):
    t_seconds = FiniteFloat(min_value=0)
    hand = serializers.ChoiceField(choices=['left', 'right', 'unknown'])
    source = serializers.ChoiceField(choices=['audio', 'video', 'reference'])
    uncertainty_ms = FiniteFloat(min_value=0)


class CaptureSerializer(serializers.Serializer):
    client_session_id = serializers.UUIDField()
    started_at = serializers.DateTimeField()
    duration_seconds = FiniteFloat(min_value=1, max_value=1800)
    bpm = serializers.IntegerField(min_value=20, max_value=200)
    capture_metadata = serializers.JSONField()
    calibration = serializers.JSONField()
    observations = ObservationSerializer(many=True, max_length=20000)
    strikes = StrikeSerializer(many=True, max_length=25000)
    recording_session = serializers.IntegerField(min_value=1, required=False, allow_null=True)

    def validate(self, attrs):
        if attrs['started_at'] > timezone.now() + timedelta(minutes=10):
            raise serializers.ValidationError({'started_at': 'Session clock is more than ten minutes ahead.'})
        for field in ['capture_metadata', 'calibration']:
            value = attrs[field]
            if not isinstance(value, dict):
                raise serializers.ValidationError({field: 'Expected an object.'})
            try:
                encoded = json.dumps(value, allow_nan=False)
            except (ValueError, TypeError):
                raise serializers.ValidationError({field: 'Expected finite JSON values.'})
            if len(encoded) > 16000:
                raise serializers.ValidationError({field: 'Metadata exceeds 16,000 characters.'})
        if attrs['calibration'].get('status') not in ['unvalidated', 'invalid', 'expired']:
            raise serializers.ValidationError({'calibration': 'A validated calibration is not available in this engine.'})
        for field in ['observations', 'strikes']:
            previous = -1
            seen = set()
            for row in attrs[field]:
                t = row['t_seconds']
                key = (t, row['hand'])
                if t < previous or t > attrs['duration_seconds'] or key in seen:
                    raise serializers.ValidationError({field: 'Require ordered, unique timestamps within the session.'})
                previous = t
                seen.add(key)
        return attrs


def measurement_summary(measurement):
    samples = measurement.sample_count
    candidates = measurement.candidate_count
    return {
        'id': measurement.id,
        'validation_status': 'experimental',
        'available': True,
        'calibration_status': measurement.calibration.get('status', 'invalid'),
        'sample_count': samples,
        'missing_count': samples - candidates,
        'candidate_coverage': candidates / samples if samples else None,
        'tracking_coverage': None,
        'height_inches': None,
        'timing_accuracy_ms': None,
        'fluidity': None,
    }


class MeasurementSerializer(serializers.ModelSerializer):
    summary = serializers.SerializerMethodField()
    validation_status = serializers.SerializerMethodField()

    class Meta:
        model = DrummingMeasurement
        fields = ['id', 'session', 'client_session_id', 'started_at', 'duration_seconds',
                  'bpm', 'capture_metadata', 'calibration', 'observations', 'strikes',
                  'validation_status', 'summary', 'created_at']

    def get_summary(self, obj):
        return measurement_summary(obj)

    def get_validation_status(self, obj):
        return 'experimental'


class MeasurementIndexSerializer(MeasurementSerializer):
    class Meta(MeasurementSerializer.Meta):
        fields = ['id', 'session', 'client_session_id', 'started_at', 'duration_seconds',
                  'bpm', 'validation_status', 'summary', 'created_at']


class DrummingSessionViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated]
    serializer_class = MeasurementSerializer
    parser_classes = [CaptureJSONParser]
    http_method_names = ['get', 'post', 'head', 'options']

    def initial(self, request, *args, **kwargs):
        if not settings.PRACTICA_DRUMMING_ENABLED:
            raise Http404
        return super().initial(request, *args, **kwargs)

    def get_queryset(self):
        queryset = DrummingMeasurement.objects.filter(session__user=self.request.user).select_related('session')
        if self.action == 'list':
            queryset = queryset.defer('observations', 'strikes', 'capture_metadata')
        return queryset

    def get_serializer_class(self):
        return MeasurementIndexSerializer if self.action == 'list' else MeasurementSerializer

    def create(self, request):
        serializer = CaptureSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        digest = hashlib.sha256(json.dumps(data, sort_keys=True, default=str).encode()).hexdigest()
        identity = f"drumming:{data['client_session_id']}"

        def existing_response():
            existing = self.get_queryset().filter(client_session_id=data['client_session_id']).first()
            if existing:
                if existing.payload_digest != digest:
                    return Response({'detail': 'This session ID already contains different observations.'}, status=409)
                return Response(MeasurementSerializer(existing).data)
            return None

        existing = existing_response()
        if existing is not None:
            return existing
        try:
            with transaction.atomic():
                recording_id = data.get('recording_session')
                if recording_id:
                    session = Session.objects.select_for_update().filter(pk=recording_id, user=request.user).first()
                    if not session or not session.video_file:
                        raise serializers.ValidationError({'recording_session': 'An owned recording is required.'})
                    # Another identical retry may have completed while this request waited for the lock.
                    existing = existing_response()
                    if existing is not None:
                        return existing
                    if DrummingMeasurement.objects.filter(session=session).exists():
                        raise serializers.ValidationError({'recording_session': 'Recording already has measurements.'})
                else:
                    session = Session.objects.create(
                        user=request.user, title='Single-stroke roll', practice_series='Drums',
                        duration_seconds=math.ceil(data['duration_seconds']),
                        video_file='', processing_status=Session.STATUS_MEASUREMENTS,
                        client_upload_id=identity,
                    )
                    # recorded_at is auto_now_add on the existing Session model.
                    Session.objects.filter(pk=session.pk).update(recorded_at=data['started_at'])
                measurement = DrummingMeasurement.objects.create(
                    session=session, client_session_id=data['client_session_id'],
                    started_at=data['started_at'], duration_seconds=data['duration_seconds'], bpm=data['bpm'],
                    capture_metadata=data['capture_metadata'], calibration=data['calibration'],
                    observations=data['observations'], strikes=data['strikes'], payload_digest=digest,
                    sample_count=len(data['observations']),
                    candidate_count=sum(row['x'] is not None for row in data['observations']),
                )
        except IntegrityError:
            existing = existing_response()
            if existing is not None:
                return existing
            return Response({'detail': 'Session identity is already in use.'}, status=409)
        return Response(MeasurementSerializer(measurement).data, status=status.HTTP_201_CREATED)
