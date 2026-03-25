output "wireguard_public_ip" {
  description = "Elastic IP for WireGuard endpoint"
  value       = aws_eip.wireguard.public_ip
}

output "wireguard_instance_id" {
  value = aws_instance.wireguard.id
}

output "wireguard_port" {
  value = var.wireguard_port
}

output "ssh_hint" {
  description = "If ssh_public_key was set, connect as ubuntu@<wireguard_public_ip> with matching private key"
  value       = var.ssh_public_key != "" ? "ssh ubuntu@${aws_eip.wireguard.public_ip}" : "No SSH key configured; use SSM Session Manager"
}

output "ssm_parameters_note" {
  value = "After first boot (~2 min), read /vpn/server_public_key, /vpn/endpoint, /vpn/server_private_subnet in Systems Manager Parameter Store (region ${var.aws_region})."
}
