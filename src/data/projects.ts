export type ProjectDifficulty = "Beginner" | "Intermediate" | "Advanced";

export interface ProjectIdea {
  slug: string;
  title: string;
  difficulty: ProjectDifficulty;
  description: string;
  tags: string[];
}

/** Cybersecurity-relevant hands-on projects (from https://roadmap.sh/projects). */
export const PROJECT_IDEAS: ProjectIdea[] = [
  { slug: "basic-dns", title: "Basic DNS Setup", difficulty: "Beginner", description: "Purchase a custom domain and set up basic DNS records.", tags: ["DevOps", "DNS"] },
  { slug: "dummy-systemd-service", title: "Dummy Systemd Service", difficulty: "Beginner", description: "Create a long-running systemd service that logs to a file.", tags: ["Linux", "DevOps", "Systemd"] },
  { slug: "log-archive-tool", title: "Log Archive Tool", difficulty: "Beginner", description: "Build a tool to archive logs from the CLI with the date and time.", tags: ["Linux", "Bash", "Shell Scripting"] },
  { slug: "nginx-log-analyser", title: "Nginx Log Analyser", difficulty: "Beginner", description: "Write a simple tool to analyze logs from the command line.", tags: ["Linux", "Bash", "Shell Scripting"] },
  { slug: "js-password-rule-checker", title: "Password Rule Checker", difficulty: "Beginner", description: "Validate a password by reporting which rules failed.", tags: ["JavaScript", "Functions", "Strings", "Arrays"] },
  { slug: "server-stats", title: "Server Performance Stats", difficulty: "Beginner", description: "Write a script to analyse basic server performance stats.", tags: ["Linux", "Bash", "Shell Scripting"] },
  { slug: "simple-monitoring-dashboard", title: "Simple Monitoring", difficulty: "Beginner", description: "Set up a basic monitoring dashboard using Netdata.", tags: ["Monitoring", "Netdata", "Linux", "DevOps"] },
  { slug: "ssh-remote-server-setup", title: "SSH Remote Server Setup", difficulty: "Beginner", description: "Setup a basic remote linux server and configure it to allow SSH.", tags: ["DevOps", "Linux"] },
  { slug: "automated-backups", title: "Automated DB Backups", difficulty: "Intermediate", description: "Setup a scheduled workflow to backup a Database every 12 hours", tags: ["Bash", "DevOps"] },
  { slug: "bastion-host", title: "Bastion Host", difficulty: "Intermediate", description: "Setup a bastion host for managing access to private infrastructure.", tags: ["DevOps", "Security", "Linux"] },
  { slug: "broadcast-server", title: "Broadcast Server", difficulty: "Intermediate", description: "Build a server that can broadcast messages to connected clients.", tags: ["Networking", "WebSockets", "HTTP"] },
  { slug: "configuration-management", title: "Configuration Management", difficulty: "Intermediate", description: "Write an Ansible playbook to configure a Linux server.", tags: ["Ansible", "Linux", "DevOps"] },
  { slug: "dockerized-service-deployment", title: "Dockerized Service", difficulty: "Intermediate", description: "Use GitHub Actions to Deploy a Dockerized Node.js Service", tags: ["Node.js", "Docker", "DevOps"] },
  { slug: "file-integrity-checker", title: "File Integrity Checker", difficulty: "Intermediate", description: "Verify the integrity of application log files to detect tampering.", tags: ["Bash", "Python", "Linux", "Cyber Security"] },
  { slug: "linux-server-setup", title: "Linux Server Setup", difficulty: "Intermediate", description: "Learn to set up and secure a Linux server from scratch.", tags: ["Linux"] },
  { slug: "vpn-server-setup", title: "VPN Server Setup", difficulty: "Intermediate", description: "Set up a WireGuard or OpenVPN server to secure remote access.", tags: ["WireGuard"] },
  { slug: "blue-green-deployment", title: "Blue-Green Deployment", difficulty: "Advanced", description: "Setup a blue-green deployment strategy for your application.", tags: ["Bash", "DevOps", "Monitoring"] },
  { slug: "database-backup-utility", title: "Database Backup Utility", difficulty: "Advanced", description: "Build a database backup utility that can backup and restore any DB", tags: ["Databases", "CLI"] },
  { slug: "monitoring", title: "Prometheus and Grafana", difficulty: "Advanced", description: "Setup monitoring using Prometheus and visualize metrics in Grafana.", tags: ["Bash", "DevOps", "Monitoring"] },
  { slug: "service-discovery", title: "Service Discovery", difficulty: "Advanced", description: "Setup service discovery with dummy services and Consul", tags: ["DevOps", "Consul", "API Gateway", "Monitoring"] },
];
