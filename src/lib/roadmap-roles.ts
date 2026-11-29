import type { CareerRole, RoadmapNode } from "./types";

const ALL_ROLES: CareerRole[] = ["red", "blue", "cloud", "grc"];

const CERT_ROLES: Array<[RegExp, CareerRole[]]> = [
  [/\b(oscp|ceh|gpen|gwapt|crest)\b/i, ["red"]],
  [/\b(cisa|cism)\b/i, ["grc", "blue", "cloud"]],
  [/\b(cissp|security\+|gsec|giac)\b/i, ["red", "blue", "cloud", "grc"]],
  [/\b(network\+|ccna|linux\+|a\+)\b/i, ["red", "blue", "cloud"]],
];

const RED_ONLY_WORDS = [
  "hacking tool",
  "exploit framework",
  "privilege escalation",
  "reverse engineering",
  "parrotos",
  "kali linux",
  "distros for hacking",
  "lolbas",
  "gtfobins",
  "wadcoms",
  "buffer overflow",
  "pass the hash",
  "deauth",
  "evil twin",
  "rogue access point",
  "vlan hopping",
  "hping",
  "obfuscation",
  "unintended purposes",
  "shoulder surfing",
  "tailgating",
  "dumpster diving",
  "watering hole",
  "drive by attack",
  "typo squatting",
  "impersonation",
  "vulnhub",
  "picoctf",
  "pwn.college",
];

const BLUE_FOCUSED_WORDS = [
  "forensic",
  "threat hunting",
  "honeypot",
  "ids",
  "ips",
  "nids",
  "nips",
  "hips",
  "edr",
  "antivirus",
  "antimalware",
  "winhex",
  "autopsy",
  "memdump",
  "ftk imager",
  "virustotal",
  "urlscan",
  "any.run",
  "joe sandbox",
  "urlvoid",
  "sinkhole",
  "false negative",
  "true negative",
  "packet sniffer",
  "protocol analyzer",
  "packet capture",
  "diamond model",
  "known vs unknown",
  "apt",
];

const GRC_WORDS = [
  "compliance",
  "auditor",
  "risk",
  "iso",
  "rmf",
  "nist",
  "cis",
  "csf",
  "rules of engagement",
  "stakeholder",
  "hr",
  "legal",
  "understand audience",
  "management",
  "cia triad",
  "zero trust",
  "defense in depth",
  "backups and resiliency",
  "runbooks",
  "incident response",
  "preparation",
  "identification",
  "containment",
  "eradication",
  "recovery",
  "lessons learned",
  "vulnerability management",
  "patching",
  "group policy",
  "dlp",
  "endpoint security",
  "mfa",
  "authentication vs authorization",
  "phishing",
  "smishing",
  "whaling",
  "whishing",
  "social engineering",
  "certifications",
];

const CLOUD_SECURITY_WORDS = [
  "cloud",
  "saas",
  "paas",
  "iaas",
  "serverless",
  "infrastructure as code",
  "private",
  "public",
  "hybrid",
  "aws",
  "gcp",
  "azure",
  "s3",
  "dropbox",
  "icloud",
  "onedrive",
  "google drive",
  "box",
  "virtualization",
  "hypervisor",
  "vmware",
  "virtualbox",
  "esxi",
  "proxmox",
  "hostos",
  "guestos",
  "vm",
  "zero trust",
  "cia triad",
  "defense in depth",
  "backups and resiliency",
  "mfa",
  "authentication",
  "kerberos",
  "ldap",
  "sso",
  "ssh",
  "ssl",
  "tls",
  "http / https",
  "certificates",
  "pki",
  "cryptography",
  "hashing",
  "salting",
  "key exchange",
  "private vs public keys",
  "ipsec",
  "dnssec",
  "ldaps",
  "hardening",
  "isolation",
  "acl",
  "firewall",
  "jump server",
  "patching",
  "vulnerability management",
  "siem",
  "soar",
  "runbooks",
  "event logs",
  "syslogs",
  "netflow",
  "firewall logs",
  "incident response",
  "owasp",
  "sql injection",
  "xss",
  "csrf",
  "directory traversal",
  "dos vs ddos",
  "phishing",
  "compliance",
  "nist",
  "iso",
  "cis",
  "csf",
  "rmf",
  "risk",
  "sandbox",
  "dlp",
  "endpoint security",
  "iptables",
  "tcpdump",
  "curl",
  "linux",
  "windows",
  "macos",
  "subnetting",
  "cidr",
  "subnet mask",
  "ip",
  "nat",
  "dhcp",
  "dns",
  "vlan",
  "dmz",
  "vpn",
  "osi model",
  "ports",
  "protocols",
  "permissions",
  "nas and san",
  "python",
  "bash",
  "go",
  "javascript",
  "power shell",
  "programming",
];

/**
 * Classifies a curriculum node into career tracks so role filters include
 * foundational IT, OS, networking, and core security topics alongside
 * track-specific skills.
 */
export function classifyNodeRoles(title: string, phaseId: string): CareerRole[] {
  const t = title.toLowerCase();

  for (const [pattern, roles] of CERT_ROLES) {
    if (pattern.test(t)) return roles;
  }

  if (phaseId === "phase-cloud-skills-and-knowledge") {
    const roles = new Set<CareerRole>(["cloud", "blue"]);
    if (/(security|compliance|saas|paas|iaas|model|private|public|hybrid|on-premises|storage|s3|dropbox|icloud|box|onedrive)/i.test(t)) {
      roles.add("grc");
    }
    if (/(security|serverless|aws|gcp|azure|s3|python|go|infrastructure as code)/i.test(t)) {
      roles.add("red");
    }
    return ALL_ROLES.filter((r) => roles.has(r));
  }

  if (phaseId === "phase-ctf") {
    const roles = new Set<CareerRole>(["red"]);
    if (/(tryhackme|hackthebox|ctf)/i.test(t)) roles.add("blue");
    if (/(tryhackme|hackthebox)/i.test(t)) roles.add("cloud");
    return ALL_ROLES.filter((r) => roles.has(r));
  }

  if (phaseId === "phase-programming-skills") {
    if (t.includes("google drive")) return ["cloud", "grc"];
    if (t.includes("c++")) return ["red", "blue"];
    return ["red", "blue", "cloud"];
  }

  if (phaseId === "phase-fundamental-it-skills") {
    if (t.includes("icloud")) return ["cloud", "blue", "grc"];
    if (/(hardware|nfc|bluetooth|infrared|connection types|wifi)/i.test(t)) {
      return ["red", "blue", "cloud"];
    }
    return ["red", "blue", "cloud", "grc"];
  }

  if (phaseId === "phase-operating-systems") {
    if (/(nmap|arp|port)/i.test(t)) return ["red", "blue", "cloud"];
    if (/(operating systems|permissions|dmz|vpn|dns|troubleshooting|virtualization|vm|hypervisor)/i.test(t)) {
      return ["red", "blue", "cloud", "grc"];
    }
    if (/(packet sniffers|tcpdump|netstat|dig|nslookup|tracert|ping|route|ipconfig)/i.test(t)) {
      return ["red", "blue", "cloud"];
    }
    return ["red", "blue", "cloud"];
  }

  if (phaseId === "phase-networking-knowledge") {
    if (/(port scanners|protocol analyzers)/i.test(t)) return ["red", "blue"];
    if (/(osi model|protocols|ports|http|ssl|tls|certificates|kerberos|radius|ldap|sso|ssh|rdp|authentication|networking knowledge)/i.test(t)) {
      return ["red", "blue", "cloud", "grc"];
    }
    return ["red", "blue", "cloud"];
  }

  // phase-security-skills-and-knowledge & fallback
  const roles = new Set<CareerRole>();

  if (RED_ONLY_WORDS.some((w) => t.includes(w))) {
    roles.add("red");
  }
  if (BLUE_FOCUSED_WORDS.some((w) => t.includes(w))) {
    roles.add("blue");
  }
  if (GRC_WORDS.some((w) => t.includes(w))) {
    roles.add("grc");
  }
  if (CLOUD_SECURITY_WORDS.some((w) => t.includes(w))) {
    roles.add("cloud");
  }

  // Broad security concepts & attack awareness matter to both Red & Blue.
  if (
    roles.size === 0 ||
    /(attack|phishing|smishing|whaling|whishing|sql injection|xss|csrf|dos|mitm|spoofing|dns poisoning|replay|wpa|wireless|malware|kill chain|att&ck|osint|threat intel|hardening|cryptography|hashing|pki|key exchange|firewall|acl|zero trust|defense in depth|cia triad|mfa|authentication|vulnerability|patching|segmentation|red \/ purple|security skills)/i.test(t)
  ) {
    roles.add("red");
    roles.add("blue");
  }

  // Ensure defensive operational topics always include blue.
  if (roles.has("grc") && /(incident|runbook|backup|resiliency|vulnerability|patching|dlp|endpoint|zero trust|defense in depth|cia triad|mfa)/i.test(t)) {
    roles.add("blue");
  }

  if (roles.size === 0) {
    roles.add("red");
    roles.add("blue");
  }

  return ALL_ROLES.filter((r) => roles.has(r));
}

export function effectiveNodeRoles(node: Pick<RoadmapNode, "title" | "phaseId" | "roles">): CareerRole[] {
  const classified = classifyNodeRoles(node.title, node.phaseId);
  if (classified.length > 0) return classified;
  return node.roles?.length ? node.roles : ["red", "blue"];
}
