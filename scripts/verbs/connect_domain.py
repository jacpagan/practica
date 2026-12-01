"""Use the existing production OIDC role for one explicitly named DNS record."""
import json
import os
import subprocess

NAME = "verbs.jpagan.com."
DESIRED = {
    "Name": NAME,
    "Type": "CNAME",
    "TTL": 300,
    "ResourceRecords": [{"Value": "jacpagan.github.io."}],
}


def aws(*args):
    result = subprocess.run(
        ["aws", *args, "--output", "json"],
        check=True, capture_output=True, text=True,
    )
    return json.loads(result.stdout)


def main():
    operation = os.environ.get("OPERATION", "inspect")
    if operation not in ("inspect", "apply"):
        raise ValueError("Unsupported operation")
    zones = aws("route53", "list-hosted-zones-by-name", "--dns-name", "jpagan.com")
    matches = [z for z in zones["HostedZones"]
               if z["Name"] == "jpagan.com." and not z["Config"]["PrivateZone"]]
    if len(matches) != 1:
        raise RuntimeError("Expected exactly one existing public jpagan.com zone")
    zone_id = matches[0]["Id"]
    records = aws("route53", "list-resource-record-sets", "--hosted-zone-id", zone_id)["ResourceRecordSets"]
    existing = [r for r in records if r["Name"] == NAME]
    print(json.dumps({"operation": operation, "existing": existing, "desired": DESIRED}), flush=True)
    if existing:
        if not (len(existing) == 1 and existing[0]["Type"] == "CNAME"
                and [v["Value"].rstrip(".") for v in existing[0].get("ResourceRecords", [])]
                == ["jacpagan.github.io"]):
            raise RuntimeError("Existing DNS differs; refusing to overwrite it")
        print("The intended CNAME is already configured.")
        return
    if operation == "inspect":
        print("No record exists; apply will create only the intended CNAME.")
        return
    change = aws("route53", "change-resource-record-sets", "--hosted-zone-id", zone_id,
                 "--change-batch", json.dumps({
                     "Comment": "Connect free GitHub Pages verb lookup",
                     "Changes": [{"Action": "CREATE", "ResourceRecordSet": DESIRED}],
                 }))
    subprocess.run(["aws", "route53", "wait", "resource-record-sets-changed",
                    "--id", change["ChangeInfo"]["Id"]], check=True)
    print("Route 53 reports INSYNC for verbs.jpagan.com -> jacpagan.github.io")


if __name__ == "__main__":
    main()
