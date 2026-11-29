#!/usr/bin/env python3
"""Generate a CyberPath curriculum file from roadmap.sh/cyber-security.

Sources:
  1. https://roadmap.sh/api/v1-official-roadmap/cyber-security  (node graph)
  2. github.com/nilbuild/developer-roadmap  roadmaps/cyber-security/content/*.md
     (study notes and curated resource links for every node id)

The output is checked in as src/data/cyber-security-official.json so the app
builds without network access.
"""
import json
import re
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

API = "https://roadmap.sh/api/v1-official-roadmap/cyber-security"
TREE = "https://api.github.com/repos/kamranahmedse/developer-roadmap/git/trees/master?recursive=1"
RAW = "https://raw.githubusercontent.com/nilbuild/developer-roadmap/master/"

ROLE_RULES = [
    ("cloud", ["cloud", "aws", "azure", "gcp", "kubernetes", "container", "docker", "devops", "serverless"]),
    ("grc", ["compliance", "risk", "audit", "certification", "cis ", "nist", "iso 27001", "gdpr", "policy", "standard", "governance", "auditor"]),
    ("red", ["attack", "exploit", "hacking", "penetration", "owasp", "xss", "sql injection", "recon", "osint", "malware", "reverse engineering", "privilege escalation", "brute force", "web based", "ctf", "metasploit", "burp", "social engineering", "buffer overflow", "deauth", "password spray"]),
    ("blue", ["defense", "detection", "incident", "forensics", "siem", "ids", "ips", "monitoring", "logs", "hardening", "threat", "zero trust", "backup", "resiliency", "edr", "honeypot", "package", "dlp", "integrity"]),
]

SKIP_LABELS = {
    "Find the detailed version of this roadmap along with other similar roadmaps",
    "vertical node", "horizontal node", "Cyber Security",
}

TYPE_TO_RESOURCE = {
    "article": "article", "video": "video", "docs": "docs", "doc": "docs",
    "lab": "lab", "course": "article", "cheatsheet": "docs", "github": "docs",
    "book": "article", "podcast": "video", "tool": "lab", "challenge": "lab",
}


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "cyberpath-curriculum-generator"})
    with urllib.request.urlopen(req, timeout=40) as r:
        return r.read().decode("utf-8")


def clean(text):
    return re.sub(r"\s+", " ", text).strip()


def roles_for(title):
    t = title.lower()
    roles = set()
    for role, words in ROLE_RULES:
        if any(w in t for w in words):
            roles.add(role)
    return sorted(roles) if roles else ["red", "blue"]


def parse_markdown(md):
    md = md.replace("\r\n", "\n")
    # Split prose from the "Visit the following resources" section.
    cut = re.split(r"\nVisit the following resources|\nResources|\nLearn more", md, maxsplit=1)
    prose = cut[0]
    tail = cut[1] if len(cut) > 1 else ""

    overview_lines = []
    concepts = []
    for line in prose.split("\n"):
        s = line.strip()
        if not s:
            continue
        if s.startswith("#"):
            continue
        if s.startswith("- ") or s.startswith("* "):
            item = s[2:].strip()
            if item and not item.startswith("["):
                concepts.append(clean(re.sub(r"\*\*|`", "", item)))
            continue
        overview_lines.append(s)

    overview = "\n\n".join(overview_lines).strip()
    commands = []
    for block in re.findall(r"```[a-zA-Z]*\n(.*?)```", md, flags=re.S):
        for line in block.split("\n"):
            if line.strip():
                commands.append({"command": line.strip(), "description": "Example from the roadmap notes"})

    resources = []
    pattern = re.compile(r"\[@([^@]+)@([^\]]+)\]\(([^)]+)\)")
    for m in pattern.finditer(tail + "\n" + md):
        kind, title, url = m.group(1).strip().lower(), m.group(2).strip(), m.group(3).strip()
        if not url.startswith("http"):
            continue
        resources.append({
            "id": f"res_{len(resources)}_{abs(hash(url)) % 100000}",
            "type": TYPE_TO_RESOURCE.get(kind, "article"),
            "title": clean(title),
            "url": url,
        })
    # Deduplicate by URL.
    seen = set()
    resources = [r for r in resources if not (r["url"] in seen or seen.add(r["url"]))]

    return overview, concepts, commands, resources


def phase_for(node, topics):
    y = node["position"]["y"]
    x = node["position"]["x"]
    if x < -250 and y < 150:
        return "phase-ctf"
    if x < -250 and 150 <= y < 600:
        return "phase-certifications"
    current = None
    for topic in topics:
        if topic["position"]["y"] <= y:
            current = topic
        else:
            break
    if current is None:
        current = topics[0]
    return "phase-" + re.sub(r"[^a-z0-9]+", "-", current["data"]["label"].lower()).strip("-")


def main():
    roadmap = json.loads(get(API))
    tree = json.loads(get(TREE))
    file_map = {}
    for item in tree["tree"]:
        p = item["path"]
        if p.startswith("roadmaps/cyber-security/content/") and p.endswith(".md"):
            name = p.rsplit("/", 1)[1]
            if "@" in name:
                file_map[name.rsplit("@", 1)[1][:-3]] = p

    topic_nodes = [n for n in roadmap["nodes"] if n["type"] == "topic"]
    topic_nodes.sort(key=lambda n: n["position"]["y"])

    useful = []
    for n in roadmap["nodes"]:
        label = clean((n.get("data") or {}).get("label", ""))
        if n["type"] not in ("topic", "subtopic", "label", "paragraph"):
            continue
        if not label or label in SKIP_LABELS:
            continue
        useful.append(n)
    useful.sort(key=lambda n: (n["position"]["y"], n["position"]["x"]))

    id_to_path = {n["id"]: file_map.get(n["id"]) for n in useful}

    def fetch_content(item):
        node_id, path = item
        if not path:
            return node_id, ""
        try:
            return node_id, get(RAW + path)
        except Exception as exc:  # noqa: BLE001
            print(f"warn: {path}: {exc}")
            return node_id, ""

    contents = {}
    with ThreadPoolExecutor(max_workers=16) as pool:
        futures = [pool.submit(fetch_content, item) for item in id_to_path.items()]
        for future in as_completed(futures):
            node_id, md = future.result()
            contents[node_id] = md

    phases = []
    phase_seen = set()
    for n in topic_nodes:
        key = "phase-" + re.sub(r"[^a-z0-9]+", "-", n["data"]["label"].lower()).strip("-")
        if key in phase_seen:
            continue
        phase_seen.add(key)
        phases.append({
            "id": key,
            "title": clean(n["data"]["label"]),
            "subtitle": "Core milestone from the official Cyber Security roadmap",
            "order": len(phases),
            "color": "#FACC15",
            "icon": "ShieldCheck",
        })
    for key, title, subtitle in [
        ("phase-ctf", "CTFs (Capture the Flag)", "Hands-on labs and practice platforms"),
        ("phase-certifications", "Certifications", "Beginner and advanced security certifications"),
    ]:
        if key not in phase_seen:
            phases.append({"id": key, "title": title, "subtitle": subtitle, "order": len(phases), "color": "#34D399", "icon": "Award"})

    by_phase = {p["id"]: [] for p in phases}
    nodes = []
    for n in useful:
        label = clean(n["data"]["label"])
        phase_id = phase_for(n, topic_nodes)
        if phase_id not in by_phase:
            phase_id = phases[0]["id"]
        md = contents.get(n["id"], "")
        overview, concepts, commands, resources = parse_markdown(md) if md else ("", [], [], [])
        if not overview:
            overview = f"**{label}** is part of the official Cyber Security Expert roadmap. Study the concepts below and use the curated resources to go deeper."
        tier = "core" if n["type"] == "topic" else ("optional" if n["type"] in ("label", "paragraph") else "sub")
        summary = clean(re.sub(r"[*`#]", "", overview))[:180]
        nodes.append({
            "id": n["id"],
            "title": label,
            "phaseId": phase_id,
            "tier": tier,
            "roles": roles_for(label),
            "order": len(by_phase[phase_id]),
            "position": {
                "x": round((n["position"]["x"] + 500) * 0.9, 1),
                "y": round((n["position"]["y"] + 200) * 2.2, 1),
            },
            "summary": summary,
            "studyGuide": {
                "overview": overview,
                "realWorld": "",
                "keyConcepts": concepts[:10],
                "commands": commands[:12],
                "resources": resources[:12],
            },
        })
        by_phase[phase_id].append(n["id"])

    node_ids = {n["id"] for n in nodes}
    edges = []
    seen_edges = set()
    for e in roadmap.get("edges", []):
        s, t = e.get("source"), e.get("target")
        if s in node_ids and t in node_ids and s != t:
            key = (s, t)
            if key not in seen_edges:
                seen_edges.add(key)
                edges.append({"id": f"e_{s}_{t}", "source": s, "target": t, "label": ""})

    # Connect each phase's topics in reading order so the canvas forms a spine.
    for phase_id, ids in by_phase.items():
        for a, b in zip(ids, ids[1:]):
            if (a, b) not in seen_edges:
                seen_edges.add((a, b))
                edges.append({"id": f"e_{a}_{b}", "source": a, "target": b, "label": ""})

    # Connect phase milestones in sequence.
    milestones = [n["id"] for n in nodes if n["tier"] == "core"]
    for a, b in zip(milestones, milestones[1:]):
        if (a, b) not in seen_edges:
            seen_edges.add((a, b))
            edges.append({"id": f"e_{a}_{b}", "source": a, "target": b, "label": ""})

    out = {"source": "https://roadmap.sh/cyber-security", "phases": phases, "nodes": nodes, "edges": edges}
    target = Path(__file__).resolve().parent.parent / "src" / "data" / "cyber-security-official.json"
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    print(f"wrote {target} ({target.stat().st_size} bytes)")
    print(f"phases={len(phases)} nodes={len(nodes)} edges={len(edges)} notes={sum(1 for v in contents.values() if v)}")


if __name__ == "__main__":
    main()
