import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SERVER = ROOT / "mcp" / "server.py"


def send_rpc(requests: list[dict], data_dir: Path) -> list[dict]:
    payload = "\n".join(json.dumps(r) for r in requests) + "\n"
    proc = subprocess.run(
        [sys.executable, str(SERVER), "--data-dir", str(data_dir)],
        input=payload,
        text=True,
        capture_output=True,
        check=True,
        timeout=15,
    )
    return [json.loads(line) for line in proc.stdout.splitlines() if line.strip()]


class StepInSyncMcpTests(unittest.TestCase):
    def test_mcp_initialize_resources_and_app_metadata(self):
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            responses = send_rpc(
                [
                    {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2024-11-05"}},
                    {"jsonrpc": "2.0", "method": "notifications/initialized"},
                    {"jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {}},
                    {"jsonrpc": "2.0", "id": 3, "method": "resources/list", "params": {}},
                    {"jsonrpc": "2.0", "id": 4, "method": "resources/read", "params": {"uri": "ui://step-in-sync/showcase.html"}},
                    {"jsonrpc": "2.0", "id": 5, "method": "tools/call", "params": {"name": "open_step_in_sync", "arguments": {}}},
                ],
                Path(tmp),
            )
            by_id = {r["id"]: r["result"] for r in responses}
            self.assertEqual(by_id[1]["serverInfo"]["name"], "step-in-sync-mcp")

            tools = {t["name"]: t for t in by_id[2]["tools"]}
            self.assertIn("open_step_in_sync", tools)
            meta = tools["open_step_in_sync"]["_meta"]
            self.assertEqual(meta["ui"]["resourceUri"], "ui://step-in-sync/showcase.html")
            entrypoints = [e["type"] for e in meta["com.google.antigravity/ui"]["entrypoints"]]
            self.assertIn("aux_pane", entrypoints)

            self.assertEqual(by_id[3]["resources"][0]["mimeType"], "text/html;profile=mcp-app")
            html = by_id[4]["contents"][0]["text"]
            self.assertIn("Step in Sync", html)
            self.assertIn("ui/initialize", html)

            self.assertEqual(by_id[5]["_meta"]["ui"]["resourceUri"], "ui://step-in-sync/showcase.html")
            self.assertGreaterEqual(len(by_id[5]["structuredContent"]["events"]), 2)

    def test_mcp_enquiry_dedup_and_rsvp_room_conflict(self):
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmp:
            data_dir = Path(tmp)
            responses = send_rpc(
                [
                    {
                        "jsonrpc": "2.0",
                        "id": 10,
                        "method": "tools/call",
                        "params": {
                            "name": "log_enquiry",
                            "arguments": {
                                "name": "Neha &Vikram",
                                "phone": "+91 98201-55443",
                                "eventDate": "2026-12-28",
                                "package": "Planner Pro",
                                "campaign": "sangeet-showcase-2026",
                                "partnerRef": "studio_raj",
                            },
                        },
                    },
                    {
                        "jsonrpc": "2.0",
                        "id": 11,
                        "method": "tools/call",
                        "params": {
                            "name": "log_enquiry",
                            "arguments": {
                                "name": "Neha & Vikram",
                                "phone": "9820155443",
                                "eventDate": "2026-12-28",
                                "package": "Planner Pro",
                                "partnerRef": "studio_raj",
                            },
                        },
                    },
                    {
                        "jsonrpc": "2.0",
                        "id": 12,
                        "method": "tools/call",
                        "params": {
                            "name": "update_rsvp",
                            "arguments": {
                                "eventId": "rhea-kabir-sangeet",
                                "householdName": "Mehta Family (Groom's Uncle)",
                                "adults": 5,
                                "children": 1,
                                "veg": 4,
                                "jain": 2,
                                "nonVeg": 0,
                            },
                        },
                    },
                    {
                        "jsonrpc": "2.0",
                        "id": 13,
                        "method": "tools/call",
                        "params": {
                            "name": "update_rsvp",
                            "arguments": {
                                "eventId": "rhea-kabir-sangeet",
                                "householdName": "Kapoor Cousins",
                                "adults": 2,
                                "veg": 2,
                                "hotel": "Four Seasons Worli",
                                "roomNumber": "1402",
                                "checkIn": "2026-11-13",
                                "checkOut": "2026-11-15",
                            },
                        },
                    },
                ],
                data_dir,
            )
            by_id = {r["id"]: r["result"]["structuredContent"] for r in responses}
            self.assertEqual(by_id[10]["status"], "created")
            self.assertEqual(by_id[11]["status"], "duplicate")
            self.assertEqual(by_id[10]["totalEnquiries"], by_id[11]["totalEnquiries"])
            self.assertEqual(by_id[11]["enquiry"]["partnerRef"], "studio_raj")

            self.assertEqual(by_id[12]["action"], "updated")
            self.assertEqual(by_id[12]["mealTotals"], {"veg": 5, "jain": 2, "nonVeg": 1})
            self.assertIn("Mehta Family (Groom's Uncle)", by_id[13]["roomConflicts"])


if __name__ == "__main__":
    unittest.main()
