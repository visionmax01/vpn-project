variable "aws_region" {
  type        = string
  description = "AWS region (use ap-south-1 for Mumbai)"
  default     = "ap-south-1"
}

variable "instance_type" {
  type    = string
  default = "t3.micro"
}

variable "wireguard_port" {
  type    = number
  default = 51820
}

variable "vpn_subnet_cidr" {
  type        = string
  description = "WireGuard tunnel IP range (server uses .1)"
  default     = "10.0.0.0/24"
}

variable "ssh_public_key" {
  type        = string
  description = "SSH public key for ubuntu user (required for API/Railway to run wg commands via SSH)"
  default     = ""
}

variable "ssh_allowed_cidr_blocks" {
  type        = list(string)
  description = "Restrict TCP/22; use Railway/static IPs in production. Default allows world (key-only)."
  default     = ["0.0.0.0/0"]
}

variable "project_tag" {
  type    = string
  default = "vpn-stack"
}
