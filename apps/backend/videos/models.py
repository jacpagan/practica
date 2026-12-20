from django.db import models
from django.db.models import Q
from django.contrib.auth.models import User
import secrets
from django.utils import timezone


class Profile(models.Model):
    """Extended user profile."""
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='profile')
    display_name = models.CharField(max_length=100, blank=True)

    def __str__(self):
        return self.display_name or self.user.username


class SignupInviteCode(models.Model):
    code = models.CharField(max_length=64, unique=True, blank=True)
    label = models.CharField(max_length=120, blank=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_signup_invite_codes')
    is_active = models.BooleanField(default=True)
    max_uses = models.PositiveIntegerField(default=1)
    use_count = models.PositiveIntegerField(default=0)
    last_used_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def save(self, *args, **kwargs):
        if not self.code:
            while True:
                candidate = secrets.token_urlsafe(8).replace('-', '').replace('_', '')[:12].upper()
                if not SignupInviteCode.objects.filter(code=candidate).exists():
                    self.code = candidate
                    break
        super().save(*args, **kwargs)

    def can_redeem(self):
        return self.is_active and self.use_count < self.max_uses

    def __str__(self):
        return f"SignupInviteCode {self.code} uses={self.use_count}/{self.max_uses} active={self.is_active}"


class ReviewerInvite(models.Model):
    STATUS_PENDING = 'pending'
    STATUS_CLAIMED = 'claimed'
    STATUS_REVOKED = 'revoked'
    STATUS_EXPIRED = 'expired'
    STATUS_CHOICES = [
        (STATUS_PENDING, 'Pending'),
        (STATUS_CLAIMED, 'Claimed'),
        (STATUS_REVOKED, 'Revoked'),
        (STATUS_EXPIRED, 'Expired'),
    ]

    INTENT_LIGHTWEIGHT_REVIEW = 'lightweight_review'
    INTENT_ROSTER_JOIN = 'roster_join'
    INTENT_CHOICES = [
        (INTENT_LIGHTWEIGHT_REVIEW, 'Lightweight Review'),
        (INTENT_ROSTER_JOIN, 'Roster Join'),
    ]

    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_reviewer_invites')
    student = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviewer_invites')
    invite_code = models.OneToOneField(SignupInviteCode, on_delete=models.CASCADE, related_name='reviewer_invite')
    review_link = models.ForeignKey('ReviewLink', on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewer_invites')
    session = models.ForeignKey('Session', on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewer_invites')
    review_request = models.ForeignKey('ReviewRequest', on_delete=models.SET_NULL, null=True, blank=True, related_name='reviewer_invites')
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default=STATUS_PENDING)
    intent = models.CharField(max_length=24, choices=INTENT_CHOICES, default=INTENT_LIGHTWEIGHT_REVIEW)
    claimed_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='claimed_reviewer_invites')
    claimed_at = models.DateTimeField(null=True, blank=True)
    expires_at = models.DateTimeField()
    label = models.CharField(max_length=120, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def mark_expired_if_needed(self, *, save=True):
        if self.status == self.STATUS_PENDING and self.expires_at <= timezone.now():
            self.status = self.STATUS_EXPIRED
            if self.invite_code_id and self.invite_code.is_active:
                self.invite_code.is_active = False
                if save:
                    self.invite_code.save(update_fields=['is_active', 'updated_at'])
            if save:
                self.save(update_fields=['status', 'updated_at'])
        return self.status

    def can_claim(self):
        self.mark_expired_if_needed(save=True)
        return self.status == self.STATUS_PENDING and self.invite_code.can_redeem()

    @property
    def owner(self):
        return self.student

    @owner.setter
    def owner(self, value):
        self.student = value

    @property
    def member(self):
        return self.student

    @member.setter
    def member(self, value):
        self.student = value

    def __str__(self):
        return f"ReviewerInvite {self.id} member={self.student_id} status={self.status} intent={self.intent}"

class Exercise(models.Model):
    """A named exercise in the library."""
    name = models.CharField(max_length=200, unique=True)
    category = models.CharField(max_length=100, blank=True)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name
class Tag(models.Model):
    """A freeform label for organizing sessions."""
    name = models.CharField(max_length=100, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['name']

    def __str__(self):
        return self.name


class Session(models.Model):
    """A learner-owned private proof inside the skill game."""
    STATUS_UPLOADED = 'uploaded'
    STATUS_PROCESSING = 'processing'
    STATUS_READY = 'ready'
    STATUS_FAILED = 'failed'
    STATUS_MEASUREMENTS = 'measurements'
    STATUS_CHOICES = [
        (STATUS_UPLOADED, 'Uploaded'),
        (STATUS_PROCESSING, 'Processing'),
        (STATUS_READY, 'Ready'),
        (STATUS_FAILED, 'Failed'),
        (STATUS_MEASUREMENTS, 'Measurements only'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='sessions', null=True, blank=True)
    title = models.CharField(max_length=200)
    practice_series = models.CharField(max_length=200, blank=True, db_index=True)
    description = models.TextField(blank=True)
    reference_title = models.CharField(max_length=200, blank=True)
    reference_url = models.URLField(blank=True)
    video_file = models.FileField(upload_to='sessions/')
    processing_status = models.CharField(max_length=16, choices=STATUS_CHOICES, default=STATUS_UPLOADED)
    processing_job_id = models.CharField(max_length=64, blank=True, db_index=True)
    processing_error = models.TextField(blank=True)
    client_upload_id = models.CharField(max_length=64, blank=True, db_index=True)
    tags = models.ManyToManyField(Tag, blank=True, related_name='sessions')
    ml_training_enabled = models.BooleanField(default=False, db_index=True)
    ml_training_consent_source = models.CharField(max_length=64, blank=True)
    ml_training_consent_at = models.DateTimeField(null=True, blank=True)
    ml_training_consent_revoked_at = models.DateTimeField(null=True, blank=True)
    ml_training_consent_revocation_source = models.CharField(max_length=64, blank=True)
    duration_seconds = models.IntegerField(null=True, blank=True)
    timing_metadata = models.JSONField(null=True, blank=True)
    recorded_at = models.DateTimeField(auto_now_add=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-recorded_at']
        indexes = [
            models.Index(fields=['user', 'recorded_at']),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'client_upload_id'],
                condition=~Q(client_upload_id=''),
                name='session_user_client_upload_uniq',
            ),
        ]

    def __str__(self):
        return self.title


class DrummingMeasurement(models.Model):
    """Experimental observations attached to the existing private session archive."""

    session = models.OneToOneField(Session, on_delete=models.CASCADE, related_name='drumming_measurement')
    client_session_id = models.UUIDField(unique=True)
    started_at = models.DateTimeField()
    duration_seconds = models.FloatField()
    bpm = models.PositiveSmallIntegerField()
    capture_metadata = models.JSONField(default=dict)
    calibration = models.JSONField(default=dict)
    observations = models.JSONField(default=list)
    strikes = models.JSONField(default=list)
    sample_count = models.PositiveIntegerField(default=0)
    candidate_count = models.PositiveIntegerField(default=0)
    payload_digest = models.CharField(max_length=64)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-started_at', '-id']


class SessionAsset(models.Model):
    """Derived playback/scrubbing assets for a session."""

    TYPE_PROXY_MP4 = 'proxy_mp4'
    TYPE_HLS_MASTER = 'hls_master'
    TYPE_THUMB_SPRITE = 'thumb_sprite'
    TYPE_THUMB_VTT = 'thumb_vtt'
    TYPE_CHOICES = [
        (TYPE_PROXY_MP4, 'Proxy MP4'),
        (TYPE_HLS_MASTER, 'HLS Master'),
        (TYPE_THUMB_SPRITE, 'Thumbnail Sprite'),
        (TYPE_THUMB_VTT, 'Thumbnail VTT'),
    ]

    session = models.ForeignKey(Session, on_delete=models.CASCADE, related_name='assets')
    asset_type = models.CharField(max_length=32, choices=TYPE_CHOICES)
    object_key = models.CharField(max_length=512)
    content_type = models.CharField(max_length=120, blank=True)
    metadata_json = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['asset_type', '-created_at']
        constraints = [
            models.UniqueConstraint(fields=['session', 'asset_type'], name='session_asset_session_type_uniq'),
        ]

    def __str__(self):
        return f"SessionAsset session={self.session_id} type={self.asset_type}"


class SessionProofResult(models.Model):
    """Member-scored result data for one proof."""

    DIRECTION_HIGHER = 'higher'
    DIRECTION_LOWER = 'lower'
    DIRECTION_RATED = 'rated'
    DIRECTION_CHOICES = [
        (DIRECTION_HIGHER, 'Higher is better'),
        (DIRECTION_LOWER, 'Lower is better'),
        (DIRECTION_RATED, 'Rated'),
    ]

    SOURCE_SELF = 'self'
    SOURCE_PEER = 'peer'
    SOURCE_REVIEWER = 'reviewer'
    SOURCE_AI = 'ai'
    SOURCE_CHOICES = [
        (SOURCE_SELF, 'Self'),
        (SOURCE_PEER, 'Peer'),
        (SOURCE_REVIEWER, 'Reviewer'),
        (SOURCE_AI, 'AI'),
    ]

    session = models.OneToOneField(Session, on_delete=models.CASCADE, related_name='proof_result')
    drill_name = models.CharField(max_length=200, blank=True, db_index=True)
    metric_name = models.CharField(max_length=120, blank=True)
    value = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    unit = models.CharField(max_length=40, blank=True)
    target_value = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    target_unit = models.CharField(max_length=40, blank=True)
    ranking_direction = models.CharField(max_length=16, choices=DIRECTION_CHOICES, default=DIRECTION_HIGHER)
    source = models.CharField(max_length=16, choices=SOURCE_CHOICES, default=SOURCE_SELF)
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['drill_name', 'metric_name', '-updated_at']
        indexes = [
            models.Index(fields=['drill_name', 'metric_name']),
            models.Index(fields=['ranking_direction']),
        ]

    def __str__(self):
        label = self.drill_name or self.metric_name or 'proof result'
        return f"{label} for session={self.session_id}"


class Routine(models.Model):
    """A private member-owned routine for repeatable proof and journal entries."""

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='routines')
    name = models.CharField(max_length=160)
    category = models.CharField(max_length=80, blank=True, db_index=True)
    purpose = models.TextField(blank=True)
    learned_from = models.CharField(max_length=160, blank=True)
    is_default = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True, db_index=True)
    is_today = models.BooleanField(default=False, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['category', 'name']
        constraints = [
            models.UniqueConstraint(fields=['user', 'name'], name='routine_user_name_uniq'),
            models.UniqueConstraint(fields=['user'], condition=models.Q(is_today=True), name='routine_one_today_per_user'),
        ]
        indexes = [
            models.Index(fields=['user', 'is_active']),
            models.Index(fields=['user', 'category']),
        ]

    def __str__(self):
        return f"{self.name} ({self.user})"


class RoutineItem(models.Model):
    """One repeatable action inside a routine."""

    routine = models.ForeignKey(Routine, on_delete=models.CASCADE, related_name='items')
    name = models.CharField(max_length=160)
    default_unit = models.CharField(max_length=40, blank=True)
    default_target_quantity = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    sort_order = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['sort_order', 'name']
        constraints = [
            models.UniqueConstraint(fields=['routine', 'name'], name='routine_item_routine_name_uniq'),
        ]

    def __str__(self):
        return f"{self.routine.name}: {self.name}"


class JournalEntry(models.Model):
    """A private non-video proof entry for food, therapy, classes, habits, and fitness."""

    TYPE_MEAL = 'meal'
    TYPE_RECIPE = 'recipe'
    TYPE_LESSON_NOTE = 'lesson_note'
    TYPE_FITNESS = 'fitness'
    TYPE_HABIT = 'habit'
    TYPE_THERAPY = 'therapy'
    TYPE_CLASS_NOTE = 'class_note'
    TYPE_CHOICES = [
        (TYPE_MEAL, 'Meal'),
        (TYPE_RECIPE, 'Recipe'),
        (TYPE_LESSON_NOTE, 'Lesson note'),
        (TYPE_FITNESS, 'Fitness'),
        (TYPE_HABIT, 'Habit'),
        (TYPE_THERAPY, 'Therapy'),
        (TYPE_CLASS_NOTE, 'Class note'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='journal_entries')
    routine = models.ForeignKey(Routine, on_delete=models.SET_NULL, null=True, blank=True, related_name='journal_entries')
    routine_item = models.ForeignKey(RoutineItem, on_delete=models.SET_NULL, null=True, blank=True, related_name='journal_entries')
    entry_type = models.CharField(max_length=24, choices=TYPE_CHOICES, default=TYPE_HABIT, db_index=True)
    title = models.CharField(max_length=200)
    category = models.CharField(max_length=80, blank=True, db_index=True)
    metric_name = models.CharField(max_length=160, blank=True, db_index=True)
    quantity = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    unit = models.CharField(max_length=40, blank=True)
    notes = models.TextField(blank=True)
    occurred_at = models.DateTimeField(default=timezone.now, db_index=True)
    tags = models.ManyToManyField(Tag, blank=True, related_name='journal_entries')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-occurred_at', '-id']
        indexes = [
            models.Index(fields=['user', 'occurred_at']),
            models.Index(fields=['user', 'entry_type', 'occurred_at']),
            models.Index(fields=['user', 'category', 'occurred_at']),
        ]

    def __str__(self):
        return self.title


class JournalAttachment(models.Model):
    """A private media/file attachment for a journal entry."""

    TYPE_IMAGE = 'image'
    TYPE_VIDEO = 'video'
    TYPE_DOCUMENT = 'document'
    TYPE_CHOICES = [
        (TYPE_IMAGE, 'Image'),
        (TYPE_VIDEO, 'Video'),
        (TYPE_DOCUMENT, 'Document'),
    ]

    entry = models.ForeignKey(JournalEntry, on_delete=models.CASCADE, related_name='attachments')
    file = models.FileField(upload_to='journal_attachments/')
    media_type = models.CharField(max_length=16, choices=TYPE_CHOICES)
    caption = models.CharField(max_length=200, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at', 'id']

    def __str__(self):
        return f"{self.media_type} attachment for entry={self.entry_id}"


class MultipartSessionUpload(models.Model):
    """Tracks direct-to-S3 multipart uploads before a private take is created."""

    STATUS_INITIATED = 'initiated'
    STATUS_COMPLETED = 'completed'
    STATUS_ABORTED = 'aborted'
    STATUS_EXPIRED = 'expired'
    STATUS_CHOICES = [
        (STATUS_INITIATED, 'Initiated'),
        (STATUS_COMPLETED, 'Completed'),
        (STATUS_ABORTED, 'Aborted'),
        (STATUS_EXPIRED, 'Expired'),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='multipart_uploads')
    session = models.ForeignKey(Session, on_delete=models.SET_NULL, null=True, blank=True, related_name='multipart_upload_records')
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default=STATUS_INITIATED)
    title = models.CharField(max_length=200)
    practice_series = models.CharField(max_length=200, blank=True)
    description = models.TextField(blank=True)
    reference_title = models.CharField(max_length=200, blank=True)
    reference_url = models.URLField(blank=True)
    tags_csv = models.TextField(blank=True)
    duration_seconds = models.IntegerField(null=True, blank=True)
    timing_metadata = models.JSONField(null=True, blank=True)
    original_filename = models.CharField(max_length=255)
    content_type = models.CharField(max_length=100, blank=True)
    client_upload_id = models.CharField(max_length=64, blank=True, db_index=True)
    size_bytes = models.BigIntegerField()
    s3_key = models.CharField(max_length=512)
    s3_upload_id = models.CharField(max_length=256)
    expires_at = models.DateTimeField()
    completed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'status']),
            models.Index(fields=['expires_at']),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=['user', 'client_upload_id'],
                condition=~Q(client_upload_id=''),
                name='multipart_upload_user_client_upload_uniq',
            ),
            models.UniqueConstraint(fields=['s3_key', 's3_upload_id'], name='multipart_upload_s3_key_upload_id_uniq'),
        ]

    def __str__(self):
        return f"MultipartUpload #{self.id} user={self.user_id} status={self.status}"


class Chapter(models.Model):
    """A timestamped marker within a session, linked to an exercise."""
    session = models.ForeignKey(Session, on_delete=models.CASCADE, related_name='chapters')
    exercise = models.ForeignKey(Exercise, on_delete=models.SET_NULL, null=True, blank=True, related_name='chapters')
    title = models.CharField(max_length=200, blank=True)
    timestamp_seconds = models.IntegerField(help_text="Start time in the video (seconds)")
    end_seconds = models.IntegerField(null=True, blank=True, help_text="End time (seconds), optional")
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['timestamp_seconds']

    def __str__(self):
        label = self.exercise.name if self.exercise else self.title
        mins, secs = divmod(self.timestamp_seconds, 60)
        return f"{label} @ {mins}:{secs:02d}"
class SessionLastSeen(models.Model):
    """Tracks when a user last viewed a session's video feedback."""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='session_views')
    session = models.ForeignKey('Session', on_delete=models.CASCADE, related_name='last_seen_by')
    seen_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ['user', 'session']


class VideoFeedback(models.Model):
    """A timestamped video feedback response on a session."""
    CATEGORY_TIMING = 'timing'
    CATEGORY_GROOVE = 'groove'
    CATEGORY_DYNAMICS = 'dynamics'
    CATEGORY_TECHNIQUE = 'technique'
    CATEGORY_POSTURE = 'posture'
    CATEGORY_TONE = 'tone'
    CATEGORY_CHOICES = [
        (CATEGORY_TIMING, 'Timing'),
        (CATEGORY_GROOVE, 'Groove'),
        (CATEGORY_DYNAMICS, 'Dynamics'),
        (CATEGORY_TECHNIQUE, 'Technique'),
        (CATEGORY_POSTURE, 'Posture'),
        (CATEGORY_TONE, 'Tone'),
    ]

    session = models.ForeignKey(Session, on_delete=models.CASCADE, related_name='video_feedback')
    review_request = models.ForeignKey('ReviewRequest', on_delete=models.SET_NULL, null=True, blank=True, related_name='feedback_items')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='video_feedback')
    feedback_category = models.CharField(max_length=24, choices=CATEGORY_CHOICES, blank=True)
    timestamp_seconds = models.IntegerField(null=True, blank=True)
    text = models.TextField()
    feedback_video = models.FileField(upload_to='feedback_videos/', null=True, blank=True)
    client_upload_id = models.CharField(max_length=64, blank=True, db_index=True)
    is_legacy_text_feedback = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['timestamp_seconds', 'created_at']
        constraints = [
            models.CheckConstraint(
                condition=models.Q(is_legacy_text_feedback=True) | (models.Q(feedback_video__isnull=False) & ~models.Q(feedback_video='')),
                name='video_feedback_legacy_or_video_required',
            ),
        ]

    def __str__(self):
        prefix = f"@{self.timestamp_seconds}s " if self.timestamp_seconds is not None else ""
        return f"{prefix}{self.user}: {self.text[:50]}"
# ── Private feedback links ──────────────────────────────────────────

class ReviewLink(models.Model):
    """A time-limited private link for inviting trusted authenticated feedback."""
    session = models.ForeignKey(Session, on_delete=models.CASCADE, related_name='review_links')
    token = models.CharField(max_length=40, unique=True)
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_review_links')
    expires_at = models.DateTimeField()
    is_active = models.BooleanField(default=True)
    allow_video_feedback = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    last_accessed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"ReviewLink {self.token} session={self.session_id} active={self.is_active}"


class SkillShareLink(models.Model):
    """A time-limited private link for one member-owned skill archive."""
    owner = models.ForeignKey(User, on_delete=models.CASCADE, related_name='skill_share_links')
    token = models.CharField(max_length=40, unique=True)
    practice_series = models.CharField(max_length=200, db_index=True)
    created_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='created_skill_share_links')
    expires_at = models.DateTimeField()
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    last_accessed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['owner', 'practice_series', 'created_at'], name='skillshare_owner_series_idx'),
        ]

    def __str__(self):
        return f"SkillShareLink {self.token} owner={self.owner_id} skill={self.practice_series}"


class ProofChallengeResponse(models.Model):
    """A member-owned proof recorded in response to a shared proof challenge."""

    challenge_link = models.ForeignKey(ReviewLink, on_delete=models.CASCADE, related_name='challenge_responses')
    source_session = models.ForeignKey(Session, on_delete=models.CASCADE, related_name='challenge_responses_received')
    responder = models.ForeignKey(User, on_delete=models.CASCADE, related_name='proof_challenge_responses')
    response_session = models.OneToOneField(Session, on_delete=models.CASCADE, related_name='challenge_response_submission')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['source_session', 'created_at'], name='challenge_source_created_idx'),
            models.Index(fields=['responder', 'created_at'], name='challenge_resp_created_idx'),
        ]

    def __str__(self):
        return f"ProofChallengeResponse source={self.source_session_id} response={self.response_session_id}"


class ReviewerRosterMembership(models.Model):
    """A lightweight trusted-reviewer relationship for repeat async feedback workflows."""

    reviewer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reviewer_roster_memberships')
    student = models.ForeignKey(User, on_delete=models.CASCADE, related_name='student_roster_memberships')
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_reviewer_roster_memberships')
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['reviewer_id', 'student_id']
        constraints = [
            models.UniqueConstraint(fields=['reviewer', 'student'], name='reviewer_roster_membership_reviewer_student_uniq'),
        ]

    @property
    def member(self):
        return self.student

    @member.setter
    def member(self, value):
        self.student = value

    @property
    def inviter(self):
        return self.created_by

    @inviter.setter
    def inviter(self, value):
        self.created_by = value

    def __str__(self):
        return f"MemberConnection reviewer={self.reviewer_id} member={self.student_id} active={self.is_active}"


class ReviewRequest(models.Model):
    """A structured trusted-feedback workflow around a learner-owned take."""

    STATUS_REQUESTED = 'requested'
    STATUS_OPENED = 'opened'
    STATUS_RESPONDED = 'responded'
    STATUS_VIEWED = 'viewed'
    STATUS_NEEDS_RESUBMISSION = 'needs_resubmission'
    STATUS_DECLINED_UNRELATED = 'declined_unrelated'
    STATUS_FLAGGED = 'flagged'
    STATUS_RESUBMITTED = 'resubmitted'
    STATUS_CLOSED = 'closed'
    STATUS_REVOKED = 'revoked'
    STATUS_CHOICES = [
        (STATUS_REQUESTED, 'Requested'),
        (STATUS_OPENED, 'Opened'),
        (STATUS_RESPONDED, 'Responded'),
        (STATUS_VIEWED, 'Viewed'),
        (STATUS_NEEDS_RESUBMISSION, 'Needs Resubmission'),
        (STATUS_DECLINED_UNRELATED, 'Declined Unrelated'),
        (STATUS_FLAGGED, 'Flagged'),
        (STATUS_RESUBMITTED, 'Resubmitted'),
        (STATUS_CLOSED, 'Closed'),
        (STATUS_REVOKED, 'Revoked'),
    ]

    REASON_NEEDS_NEW_TAKE = 'needs_new_take'
    REASON_UNRELATED_VIDEO = 'unrelated_video'
    REASON_UNSAFE_CONTENT = 'unsafe_content'
    REASON_SPAM = 'spam'
    REASON_OTHER = 'other'

    session = models.ForeignKey(Session, on_delete=models.CASCADE, related_name='review_requests')
    student = models.ForeignKey(User, on_delete=models.CASCADE, related_name='review_requests_as_student')
    reviewer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='review_requests_as_reviewer')
    parent_request = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='follow_up_requests')
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_review_requests_v2')
    review_link = models.OneToOneField(ReviewLink, on_delete=models.SET_NULL, null=True, blank=True, related_name='review_request')
    instrument = models.CharField(max_length=64)
    student_level = models.CharField(max_length=64, blank=True)
    goal = models.CharField(max_length=255)
    exercise_or_song = models.CharField(max_length=255, blank=True)
    notes = models.TextField(blank=True)
    requested_turnaround_hours = models.PositiveIntegerField(null=True, blank=True)
    deadline = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=24, choices=STATUS_CHOICES, default=STATUS_REQUESTED)
    status_reason = models.CharField(max_length=64, blank=True)
    status_note = models.TextField(blank=True)
    opened_at = models.DateTimeField(null=True, blank=True)
    responded_at = models.DateTimeField(null=True, blank=True)
    viewed_at = models.DateTimeField(null=True, blank=True)
    flagged_at = models.DateTimeField(null=True, blank=True)
    resubmitted_at = models.DateTimeField(null=True, blank=True)
    closed_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['reviewer', 'status']),
            models.Index(fields=['student', 'status']),
        ]

    @property
    def owner(self):
        return self.student

    @owner.setter
    def owner(self, value):
        self.student = value

    @property
    def member(self):
        return self.student

    @member.setter
    def member(self, value):
        self.student = value

    @property
    def feedback_link(self):
        return self.review_link

    @feedback_link.setter
    def feedback_link(self, value):
        self.review_link = value

    @property
    def parent_feedback_request(self):
        return self.parent_request

    @parent_feedback_request.setter
    def parent_feedback_request(self, value):
        self.parent_request = value

    def member_role_for(self, user):
        if not user or not getattr(user, 'is_authenticated', False):
            return ''
        if user.id == self.reviewer_id:
            return 'reviewer'
        if user.id == self.student_id:
            return 'owner'
        return ''

    def __str__(self):
        return f"FeedbackRequest #{self.id} session={self.session_id} reviewer={self.reviewer_id} status={self.status}"


MemberConnection = ReviewerRosterMembership
FeedbackRequest = ReviewRequest


class ReviewRequestEvent(models.Model):
    EVENT_CREATED = 'created'
    EVENT_OPENED = 'opened'
    EVENT_STATUS_CHANGED = 'status_changed'
    EVENT_RESPONDED = 'responded'
    EVENT_VIEWED = 'viewed'
    EVENT_THREAD_RENAMED = 'thread_renamed'
    EVENT_TYPES = [
        (EVENT_CREATED, 'Created'),
        (EVENT_OPENED, 'Opened'),
        (EVENT_STATUS_CHANGED, 'Status Changed'),
        (EVENT_RESPONDED, 'Responded'),
        (EVENT_VIEWED, 'Viewed'),
        (EVENT_THREAD_RENAMED, 'Thread Renamed'),
    ]

    review_request = models.ForeignKey(ReviewRequest, on_delete=models.CASCADE, related_name='events')
    actor = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='review_request_events')
    event_type = models.CharField(max_length=32, choices=EVENT_TYPES)
    from_status = models.CharField(max_length=24, blank=True)
    to_status = models.CharField(max_length=24, blank=True)
    reason_code = models.CharField(max_length=64, blank=True)
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']
        indexes = [
            models.Index(fields=['review_request', 'created_at']),
        ]

    def __str__(self):
        return f"ReviewRequestEvent request={self.review_request_id} type={self.event_type} to={self.to_status or 'n/a'}"


class FeedbackTemplate(models.Model):
    """Reusable reviewer note templates for faster trusted async feedback."""

    reviewer = models.ForeignKey(User, on_delete=models.CASCADE, related_name='feedback_templates')
    title = models.CharField(max_length=120)
    text = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['title', '-updated_at']
        constraints = [
            models.UniqueConstraint(fields=['reviewer', 'title'], name='feedback_template_reviewer_title_uniq'),
        ]

    def __str__(self):
        return f"FeedbackTemplate reviewer={self.reviewer_id} title={self.title}"


class MLDatasetSnapshot(models.Model):
    """Versioned metadata describing an exported training dataset snapshot."""

    snapshot_version = models.CharField(max_length=32, db_index=True)
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='ml_dataset_snapshots')
    session_ids_json = models.JSONField(default=list, blank=True)
    manifest_json = models.JSONField(default=dict, blank=True)
    row_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at', '-id']
        indexes = [
            models.Index(fields=['snapshot_version', 'created_at'], name='mlsnap_ver_created_idx'),
        ]

    def __str__(self):
        return f"MLDatasetSnapshot version={self.snapshot_version} rows={self.row_count}"


class MLModelSuggestion(models.Model):
    """A baseline model prediction plus the human feedback that followed it."""

    DECISION_ACCEPTED = 'accepted'
    DECISION_REJECTED = 'rejected'
    DECISION_EDITED = 'edited'
    DECISION_CHOICES = [
        (DECISION_ACCEPTED, 'Accepted'),
        (DECISION_REJECTED, 'Rejected'),
        (DECISION_EDITED, 'Edited'),
    ]

    session = models.ForeignKey(Session, on_delete=models.CASCADE, related_name='ml_suggestions')
    created_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='ml_model_suggestions')
    model_name = models.CharField(max_length=64, db_index=True)
    model_version = models.CharField(max_length=32, db_index=True)
    predicted_thread_label = models.CharField(max_length=200, blank=True)
    predicted_label_choices_json = models.JSONField(default=list, blank=True)
    confidence_json = models.JSONField(default=dict, blank=True)
    explanation_json = models.JSONField(default=dict, blank=True)
    decision = models.CharField(max_length=16, choices=DECISION_CHOICES, blank=True)
    resolved_thread_label = models.CharField(max_length=200, blank=True)
    resolved_label_choices_json = models.JSONField(default=list, blank=True)
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at', '-id']
        indexes = [
            models.Index(fields=['session', 'created_at'], name='mlsugg_session_created_idx'),
            models.Index(fields=['model_name', 'model_version'], name='mlsugg_model_version_idx'),
        ]

    def __str__(self):
        return f"MLModelSuggestion session={self.session_id} model={self.model_name}:{self.model_version}"


class ProductEventLog(models.Model):
    event_name = models.CharField(max_length=80, db_index=True)
    path = models.CharField(max_length=512, blank=True)
    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True, related_name='product_event_logs')
    is_authenticated = models.BooleanField(default=False)
    client_trace_id = models.CharField(max_length=128, blank=True)
    extra_json = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ['-created_at', '-id']
        indexes = [
            models.Index(fields=['event_name', 'created_at']),
        ]

    def __str__(self):
        return f"ProductEventLog event={self.event_name} at={self.created_at.isoformat()}"
