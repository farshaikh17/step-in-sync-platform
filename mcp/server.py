#!/usr/bin/env python3
"""Step in Sync MCP Server (STDIO JSON-RPC 2.0 + Antigravity MCP App).

Exposes live wedding operations tools (celebrations, two-way Sangeet cues,
attributable consultation enquiries with deduplication, and household RSVPs
with room-collision detection) alongside the interactive `ui://step-in-sync/showcase.html`
MCP App view for Antigravity side-pane / inline rendering.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
from pathlib import Path
from typing import Any

PROTOCOL_VERSION = "2024-11-05"
SERVER_INFO = {"name": "step-in-sync-mcp", "version": "1.0.0"}
UI_RESOURCE_URI = "ui://step-in-sync/showcase.html"
UI_MIME_TYPE = "text/html;profile=mcp-app"

REPO_ROOT = Path(__file__).resolve().parent.parent


def default_workspace() -> dict[str, Any]:
    """Return a non-PII fictional Mumbai demonstration workspace."""
    return {
        "brand": "Step in Sync",
        "domain": "stepinsync.in",
        "appDomain": "app.stepinsync.com",
        "events": [
            {
                "id": "rhea-kabir-sangeet",
                "title": "Rhea & Kabir · Sangeet & Wedding",
                "city": "Mumbai",
                "venue": "Four Seasons Worli",
                "date": "2026-11-14",
                "package": "Guest Experience",
                "status": "Active Rehearsal",
                "guestCount": 240,
            },
            {
                "id": "aanya-dev-mehendi",
                "title": "Aanya & Dev · Seafront Mehendi",
                "city": "Mumbai",
                "venue": "Taj Lands End, Bandra",
                "date": "2026-12-05",
                "package": "Planner Pro",
                "status": "Photo Keepsake Live",
                "guestCount": 180,
            },
        ],
        "cues": [
            {
                "id": "cue-1",
                "eventId": "rhea-kabir-sangeet",
                "slotTime": "19:30",
                "song": "Kesariya x Kajra Re (Cousins Medley)",
                "performers": "Bride's Cousins (8)",
                "choreographer": "Aarav · Step in Sync",
                "status": "Approved",
                "durationSec": 210,
                "practiceVideo": "rehearsal-take-03.mp4",
            },
            {
                "id": "cue-2",
                "eventId": "rhea-kabir-sangeet",
                "slotTime": "19:45",
                "song": "Gallan Goodiyaan (Parents Surprise)",
                "performers": "Kapoor & Mehta Parents",
                "choreographer": "Aarav · Step in Sync",
                "status": "Client Review",
                "durationSec": 185,
                "practiceVideo": "parents-livingroom-v2.mp4",
            },
            {
                "id": "cue-3",
                "eventId": "rhea-kabir-sangeet",
                "slotTime": "20:05",
                "song": "Teri Ore (Couple First Dance)",
                "performers": "Rhea & Kabir",
                "choreographer": "Neha · Lead Choreographer",
                "status": "Approved",
                "durationSec": 195,
                "practiceVideo": "studio-runthrough-final.mp4",
            },
        ],
        "clientRequests": [
            {
                "id": "req-1",
                "eventId": "rhea-kabir-sangeet",
                "sender": "Rhea (Bride)",
                "note": "Trim Parents Surprise intro by 20s and add uncle entry cue.",
                "status": "Open",
                "createdAt": "2026-11-01T14:20:00Z",
            }
        ],
        "households": [
            {
                "id": "hh-1",
                "eventId": "rhea-kabir-sangeet",
                "name": "Mehta Family (Groom's Uncle)",
                "rsvpStatus": "Confirmed",
                "adults": 4,
                "children": 1,
                "meals": {"veg": 3, "jain": 2, "nonVeg": 0},
                "hotel": "Four Seasons Worli",
                "roomNumber": "1402",
                "checkIn": "2026-11-13",
                "checkOut": "2026-11-15",
            },
            {
                "id": "hh-2",
                "eventId": "rhea-kabir-sangeet",
                "name": "Shah Family (Mumbai)",
                "rsvpStatus": "Confirmed",
                "adults": 2,
                "children": 0,
                "meals": {"veg": 1, "jain": 0, "nonVeg": 1},
                "hotel": "Four Seasons Worli",
                "roomNumber": "1405",
                "checkIn": "2026-11-13",
                "checkOut": "2026-11-15",
            },
        ],
        "enquiries": [
            {
                "id": "enq-1",
                "name": "Tara & Rohan",
                "phone": "+91 98200 11223",
                "city": "Mumbai",
                "eventDate": "2026-12-19",
                "package": "Guest Experience",
                "campaign": "sangeet-showcase-2026",
                "partnerRef": "lens-mumbai-01",
                "consent": True,
                "status": "Consultation Booked",
                "estimatedValueInr": 45000,
            }
        ],
    }


def _normalize_phone(phone: str) -> str:
    digits = re.sub(r"\D+", "", str(phone or ""))
    return digits[-10:] if len(digits) >= 10 else digits


class WorkspaceStore:
    def __init__(self, data_dir: Path) -> None:
        self.data_dir = data_dir
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.file = self.data_dir / "workspace.json"
        if not self.file.exists():
            self.save(default_workspace())

    def load(self) -> dict[str, Any]:
        try:
            data = json.loads(self.file.read_text(encoding="utf-8"))
            if isinstance(data, dict) and "events" in data:
                return data
        except Exception:
            pass
        data = default_workspace()
        self.save(data)
        return data

    def save(self, data: dict[str, Any]) -> None:
        self.file.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")


def build_mcp_app_html(data: dict[str, Any]) -> str:
    """Build a self-contained HTML MCP App for Antigravity inline / side-pane display."""
    payload_json = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Step in Sync · Live Showcase &amp; Command App</title>
<style>
  :root {{
    --bg: #0c0a09; --card: #161210; --line: rgba(212,175,55,0.24);
    --gold: #d4af37; --text: #f7f3eb; --muted: #b8aea0; --ok: #4ade80; --warn: #fbbf24;
  }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{ background: var(--bg); color: var(--text); font: 14px/1.5 system-ui, -apple-system, sans-serif; padding: 16px; }}
  .hdr {{ display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--line); padding-bottom: 12px; margin-bottom: 14px; gap: 10px; flex-wrap: wrap; }}
  .brand {{ font: 600 18px Georgia, serif; color: var(--gold); }}
  .tabs {{ display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 14px; }}
  button {{ background: #211b17; color: var(--text); border: 1px solid var(--line); padding: 7px 12px; border-radius: 8px; cursor: pointer; font-size: 13px; }}
  button.active, button.primary {{ background: var(--gold); color: #15100c; font-weight: 600; border-color: var(--gold); }}
  .grid {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }}
  .card {{ background: var(--card); border: 1px solid var(--line); border-radius: 10px; padding: 12px; }}
  .k {{ font-size: 11px; text-transform: uppercase; letter-spacing: .06em; color: var(--muted); }}
  .v {{ font-size: 16px; font-weight: 600; margin-top: 2px; color: var(--gold); }}
  .row {{ display: flex; justify-content: space-between; gap: 8px; padding: 8px 0; border-bottom: 1px solid rgba(255,255,255,0.06); }}
  .row:last-child {{ border-bottom: none; }}
  .pill {{ font-size: 11px; padding: 2px 8px; border-radius: 999px; background: rgba(212,175,55,0.16); color: var(--gold); }}
  .ok {{ color: var(--ok); }}
  .status {{ font-size: 12px; color: var(--muted); margin-top: 10px; }}
</style>
</head>
<body>
<div class="hdr">
  <div>
    <div class="brand">Step in Sync · Live Celebration Workspace</div>
    <div style="font-size:12px;color:var(--muted)">Connected via Antigravity MCP · stepinsync.in → app.stepinsync.com</div>
  </div>
  <span class="pill" id="modeBadge">MCP App Ready</span>
</div>
<div class="tabs">
  <button class="active" onclick="showTab('overview', this)">Celebrations</button>
  <button onclick="showTab('sangeet', this)">Two-Way Sangeet</button>
  <button onclick="showTab('enquiries', this)">Enquiry Attribution</button>
</div>
<div id="view"></div>
<div class="status" id="statusBar">Initial state loaded from workspace.json.</div>
<script>
const DATA = {payload_json};
let currentTab = 'overview';

function callHostTool(name, args) {{
  return new Promise((resolve) => {{
    if (!window.parent || window.parent === window) return resolve(null);
    const id = 'mcp-' + Date.now();
    function onMsg(ev) {{
      if (ev.data && ev.data.id === id) {{
        window.removeEventListener('message', onMsg);
        resolve(ev.data.result || null);
      }}
    }}
    window.addEventListener('message', onMsg);
    window.parent.postMessage({{ jsonrpc: '2.0', id, method: 'tools/call', params: {{ name, arguments: args || {{}} }} }}, '*');
    setTimeout(() => {{ window.removeEventListener('message', onMsg); resolve(null); }}, 1500);
  }});
}}

function render() {{
  const root = document.getElementById('view');
  if (currentTab === 'overview') {{
    const totalMeals = (DATA.households || []).reduce((acc, h) => acc + (h.meals?.veg||0) + (h.meals?.jain||0) + (h.meals?.nonVeg||0), 0);
    root.innerHTML = `
      <div class="grid" style="margin-bottom:12px">
        <div class="card"><div class="k">Active Celebrations</div><div class="v">${{DATA.events.length}}</div></div>
        <div class="card"><div class="k">Sangeet Lineup Cues</div><div class="v">${{DATA.cues.length}}</div></div>
        <div class="card"><div class="k">Confirmed Meals Tracked</div><div class="v">${{totalMeals}}</div></div>
        <div class="card"><div class="k">Attributable Enquiries</div><div class="v">${{DATA.enquiries.length}}</div></div>
      </div>
      <div class="card">
        <div class="k" style="margin-bottom:8px">Celebrations</div>
        ${{DATA.events.map(e => `<div class="row"><div><strong>${{e.title}}</strong><br><span style="color:var(--muted);font-size:12px">${{e.venue}} · ${{e.date}} · ${{e.guestCount}} guests</span></div><span class="pill">${{e.status}}</span></div>`).join('')}}
      </div>`;
  }} else if (currentTab === 'sangeet') {{
    root.innerHTML = `<div class="card"><div class="k" style="margin-bottom:8px">Choreographer ↔ Family Two-Way Sangeet Schedule</div>
      ${{DATA.cues.map(c => `<div class="row"><div><strong>${{c.slotTime}} · ${{c.song}}</strong><br><span style="color:var(--muted);font-size:12px">${{c.performers}} · ${{c.choreographer}} · Video: ${{c.practiceVideo}}</span></div><span class="pill">${{c.status}}</span></div>`).join('')}}
      <div style="margin-top:10px;padding-top:8px;border-top:1px solid rgba(255,255,255,0.08)">
        <div class="k">Client Feedback Queue</div>
        ${{(DATA.clientRequests || []).map(r => `<div class="row"><div>${{r.sender}}: "${{r.note}}"</div><span class="pill">${{r.status}}</span></div>`).join('')}}
      </div></div>`;
  }} else {{
    root.innerHTML = `<div class="card"><div class="k" style="margin-bottom:8px">Owned Enquiry Attribution (Zero Double Counting)</div>
      ${{DATA.enquiries.map(q => `<div class="row"><div><strong>${{q.name}}</strong> (${{q.package}})<br><span style="color:var(--muted);font-size:12px">Campaign: ${{q.campaign}} · Partner Ref: ${{q.partnerRef || 'direct'}}</span></div><span class="pill ok">${{q.status}}</span></div>`).join('')}}
      </div>`;
  }}
}}

function showTab(tab, btn) {{
  currentTab = tab;
  document.querySelectorAll('.tabs button').forEach(b => b.classList.remove('active'));
  if (btn) btn.classList.add('active');
  render();
}}

if (window.parent && window.parent !== window) {{
  window.parent.postMessage({{ jsonrpc: '2.0', id: 'init-1', method: 'ui/initialize', params: {{}} }}, '*');
  callHostTool('list_celebrations', {{}}).then(res => {{
    if (res && res.structuredContent && res.structuredContent.events) {{
      DATA.events = res.structuredContent.events;
      render();
      document.getElementById('statusBar').textContent = 'Synced live via Antigravity MCP host bridge.';
    }}
  }});
}}
render();
</script>
</body>
</html>"""


TOOLS = [
    {
        "name": "open_step_in_sync",
        "description": "Open the interactive Step in Sync Celebration Workspace & Showcase MCP App inside Antigravity.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
        "_meta": {
            "ui": {"resourceUri": UI_RESOURCE_URI},
            "com.google.antigravity/ui": {
                "entrypoints": [
                    {"type": "aux_pane", "title": "Step in Sync"},
                    {"type": "global", "title": "Step in Sync"},
                ]
            },
        },
    },
    {
        "name": "list_celebrations",
        "description": "List active Step in Sync weddings/celebrations, guest counts, and package tiers.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
    },
    {
        "name": "get_sangeet_lineup",
        "description": "Get choreographer cue timing, rehearsal videos, and client feedback for an event.",
        "inputSchema": {
            "type": "object",
            "properties": {"eventId": {"type": "string", "description": "Celebration event ID"}},
        },
    },
    {
        "name": "list_enquiries",
        "description": "List consultation enquiries with campaign and photographer/partner attribution codes.",
        "inputSchema": {"type": "object", "properties": {}, "additionalProperties": False},
    },
    {
        "name": "log_enquiry",
        "description": "Log a consultation enquiry with partner attribution and automatic phone+date deduplication.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "name": {"type": "string"},
                "phone": {"type": "string"},
                "eventDate": {"type": "string"},
                "package": {"type": "string"},
                "campaign": {"type": "string"},
                "partnerRef": {"type": "string"},
                "consent": {"type": "boolean"},
            },
            "required": ["name", "phone", "eventDate"],
        },
    },
    {
        "name": "update_rsvp",
        "description": "Create or update a household RSVP cleanly (no duplicate meal double-counting) and detect overlapping hotel room conflicts.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "eventId": {"type": "string"},
                "householdName": {"type": "string"},
                "adults": {"type": "integer", "minimum": 0},
                "children": {"type": "integer", "minimum": 0},
                "veg": {"type": "integer", "minimum": 0},
                "jain": {"type": "integer", "minimum": 0},
                "nonVeg": {"type": "integer", "minimum": 0},
                "hotel": {"type": "string"},
                "roomNumber": {"type": "string"},
                "checkIn": {"type": "string"},
                "checkOut": {"type": "string"},
            },
            "required": ["householdName"],
        },
    },
]


def _dates_overlap(a_start: str, a_end: str, b_start: str, b_end: str) -> bool:
    if not (a_start and a_end and b_start and b_end):
        return False
    return a_start < b_end and b_start < a_end


def handle_tool_call(store: WorkspaceStore, name: str, args: dict[str, Any]) -> dict[str, Any]:
    data = store.load()

    if name == "open_step_in_sync":
        return {
            "content": [
                {
                    "type": "text",
                    "text": f"Step in Sync Showcase ready ({len(data['events'])} celebrations, {len(data['cues'])} Sangeet cues, {len(data['enquiries'])} attributable enquiries).",
                }
            ],
            "structuredContent": {"events": data["events"], "summary": {"cues": len(data["cues"]), "enquiries": len(data["enquiries"])}},
            "_meta": {"ui": {"resourceUri": UI_RESOURCE_URI}},
        }

    if name == "list_celebrations":
        return {
            "content": [{"type": "text", "text": json.dumps(data["events"], indent=2)}],
            "structuredContent": {"events": data["events"]},
        }

    if name == "get_sangeet_lineup":
        event_id = args.get("eventId") or (data["events"][0]["id"] if data["events"] else "")
        cues = [c for c in data.get("cues", []) if not event_id or c.get("eventId") == event_id]
        reqs = [r for r in data.get("clientRequests", []) if not event_id or r.get("eventId") == event_id]
        result = {"eventId": event_id, "cues": cues, "clientRequests": reqs}
        return {"content": [{"type": "text", "text": json.dumps(result, indent=2)}], "structuredContent": result}

    if name == "list_enquiries":
        enquiries = data.get("enquiries", [])
        return {
            "content": [{"type": "text", "text": json.dumps(enquiries, indent=2)}],
            "structuredContent": {"enquiries": enquiries},
        }

    if name == "log_enquiry":
        norm_phone = _normalize_phone(args.get("phone", ""))
        ev_date = str(args.get("eventDate", "")).strip()
        for existing in data.get("enquiries", []):
            if _normalize_phone(existing.get("phone", "")) == norm_phone and existing.get("eventDate") == ev_date:
                result = {"status": "duplicate", "enquiry": existing, "totalEnquiries": len(data["enquiries"])}
                return {"content": [{"type": "text", "text": json.dumps(result, indent=2)}], "structuredContent": result}
        enquiry = {
            "id": f"enq-{int(time.time() * 1000)}",
            "name": str(args.get("name", "")).strip(),
            "phone": str(args.get("phone", "")).strip(),
            "eventDate": ev_date,
            "package": str(args.get("package") or "Gallery").strip(),
            "campaign": str(args.get("campaign") or "direct").strip(),
            "partnerRef": str(args.get("partnerRef") or "direct").strip(),
            "consent": bool(args.get("consent", True)),
            "status": "New Enquiry",
        }
        data.setdefault("enquiries", []).append(enquiry)
        store.save(data)
        result = {"status": "created", "enquiry": enquiry, "totalEnquiries": len(data["enquiries"])}
        return {"content": [{"type": "text", "text": json.dumps(result, indent=2)}], "structuredContent": result}

    if name == "update_rsvp":
        event_id = args.get("eventId") or (data["events"][0]["id"] if data["events"] else "rhea-kabir-sangeet")
        hh_name = str(args.get("householdName", "")).strip()
        room = str(args.get("roomNumber", "")).strip()
        hotel = str(args.get("hotel", "")).strip()
        check_in = str(args.get("checkIn", "")).strip()
        check_out = str(args.get("checkOut", "")).strip()

        households = data.setdefault("households", [])
        target = next((h for h in households if h.get("eventId") == event_id and h.get("name", "").lower() == hh_name.lower()), None)
        action = "updated" if target else "created"
        if not target:
            target = {"id": f"hh-{int(time.time() * 1000)}", "eventId": event_id, "name": hh_name, "rsvpStatus": "Confirmed"}
            households.append(target)

        target["adults"] = int(args.get("adults", target.get("adults", 0)))
        target["children"] = int(args.get("children", target.get("children", 0)))
        existing_meals = target.get("meals", {})
        target["meals"] = {
            "veg": int(args.get("veg", existing_meals.get("veg", 0))),
            "jain": int(args.get("jain", existing_meals.get("jain", 0))),
            "nonVeg": int(args.get("nonVeg", existing_meals.get("nonVeg", 0))),
        }
        if hotel:
            target["hotel"] = hotel
        if room:
            target["roomNumber"] = room
        if check_in:
            target["checkIn"] = check_in
        if check_out:
            target["checkOut"] = check_out

        conflicts = []
        if target.get("roomNumber"):
            for other in households:
                if other["id"] != target["id"] and other.get("hotel") == target.get("hotel") and other.get("roomNumber") == target.get("roomNumber"):
                    if _dates_overlap(target.get("checkIn", ""), target.get("checkOut", ""), other.get("checkIn", ""), other.get("checkOut", "")) or not (target.get("checkIn") and other.get("checkIn")):
                        conflicts.append(other["name"])

        event_hh = [h for h in households if h.get("eventId") == event_id]
        meal_totals = {
            "veg": sum(h.get("meals", {}).get("veg", 0) for h in event_hh),
            "jain": sum(h.get("meals", {}).get("jain", 0) for h in event_hh),
            "nonVeg": sum(h.get("meals", {}).get("nonVeg", 0) for h in event_hh),
        }
        store.save(data)
        result = {"action": action, "household": target, "mealTotals": meal_totals, "roomConflicts": conflicts}
        return {"content": [{"type": "text", "text": json.dumps(result, indent=2)}], "structuredContent": result}

    raise ValueError(f"Unknown tool: {name}")


def handle_message(store: WorkspaceStore, msg: dict[str, Any]) -> dict[str, Any] | None:
    msg_id = msg.get("id")
    method = msg.get("method", "")
    params = msg.get("params") or {}

    if method == "notifications/initialized" or msg_id is None:
        return None

    try:
        if method == "initialize":
            result = {
                "protocolVersion": PROTOCOL_VERSION,
                "capabilities": {"tools": {"listChanged": False}, "resources": {"subscribe": False, "listChanged": False}},
                "serverInfo": SERVER_INFO,
            }
        elif method == "ping":
            result = {}
        elif method == "tools/list":
            result = {"tools": TOOLS}
        elif method == "tools/call":
            result = handle_tool_call(store, params.get("name", ""), params.get("arguments") or {})
        elif method == "resources/list":
            result = {
                "resources": [
                    {
                        "uri": UI_RESOURCE_URI,
                        "name": "Step in Sync Showcase & Live Operations",
                        "description": "Interactive Obsidian & Gold showcase widget synced with workspace state.",
                        "mimeType": UI_MIME_TYPE,
                    }
                ]
            }
        elif method == "resources/read":
            uri = params.get("uri")
            if uri != UI_RESOURCE_URI:
                raise ValueError(f"Unknown resource: {uri}")
            result = {
                "contents": [
                    {
                        "uri": UI_RESOURCE_URI,
                        "mimeType": UI_MIME_TYPE,
                        "text": build_mcp_app_html(store.load()),
                        "_meta": {"ui": {"prefersBorder": True}},
                    }
                ]
            }
        else:
            return {"jsonrpc": "2.0", "id": msg_id, "error": {"code": -32601, "message": f"Method not found: {method}"}}
        return {"jsonrpc": "2.0", "id": msg_id, "result": result}
    except Exception as exc:
        return {"jsonrpc": "2.0", "id": msg_id, "error": {"code": -32000, "message": str(exc)}}


def main() -> None:
    parser = argparse.ArgumentParser(description="Step in Sync STDIO MCP Server")
    parser.add_argument(
        "--data-dir",
        default=os.environ.get("SIS_MCP_DATA", str(REPO_ROOT / ".sis-mcp-data")),
        help="Directory for workspace.json persistence",
    )
    args = parser.parse_args()
    store = WorkspaceStore(Path(args.data_dir))

    for raw in sys.stdin:
        line = raw.strip()
        if not line:
            continue
        try:
            msg = json.loads(line)
        except json.JSONDecodeError as exc:
            out = {"jsonrpc": "2.0", "id": None, "error": {"code": -32700, "message": f"Parse error: {exc}"}}
            sys.stdout.write(json.dumps(out) + "\n")
            sys.stdout.flush()
            continue
        resp = handle_message(store, msg)
        if resp is not None:
            sys.stdout.write(json.dumps(resp) + "\n")
            sys.stdout.flush()


if __name__ == "__main__":
    main()
