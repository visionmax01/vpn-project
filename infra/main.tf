data "aws_ami" "ubuntu" {
  most_recent = true
  owners      = ["099720109477"] # Canonical

  filter {
    name   = "name"
    values = ["ubuntu/images/hvm-ssd/ubuntu-jammy-22.04-amd64-server-*"]
  }

  filter {
    name   = "virtualization-type"
    values = ["hvm"]
  }
}

resource "aws_key_pair" "wireguard" {
  count      = var.ssh_public_key != "" ? 1 : 0
  key_name   = "${var.project_tag}-wg"
  public_key = var.ssh_public_key
}

data "aws_iam_policy_document" "ec2_assume" {
  statement {
    actions = ["sts:AssumeRole"]
    principals {
      type        = "Service"
      identifiers = ["ec2.amazonaws.com"]
    }
  }
}

resource "aws_iam_role" "wireguard" {
  name               = "${var.project_tag}-wg-ec2"
  assume_role_policy = data.aws_iam_policy_document.ec2_assume.json
}

resource "aws_iam_role_policy_attachment" "ssm_core" {
  role       = aws_iam_role.wireguard.name
  policy_arn = "arn:aws:iam::aws:policy/AmazonSSMManagedInstanceCore"
}

data "aws_iam_policy_document" "ssm_params" {
  statement {
    sid    = "VpnParams"
    effect = "Allow"
    actions = [
      "ssm:PutParameter",
      "ssm:GetParameter",
      "ssm:GetParameters"
    ]
    resources = ["arn:aws:ssm:${var.aws_region}:*:parameter/vpn/*"]
  }
}

resource "aws_iam_role_policy" "ssm_vpn_params" {
  name   = "${var.project_tag}-vpn-params"
  role   = aws_iam_role.wireguard.id
  policy = data.aws_iam_policy_document.ssm_params.json
}

resource "aws_iam_instance_profile" "wireguard" {
  name = "${var.project_tag}-wg-profile"
  role = aws_iam_role.wireguard.name
}

resource "aws_security_group" "wireguard" {
  name_prefix = "${var.project_tag}-wg-"
  description = "WireGuard + optional SSH for peer management"
  vpc_id      = data.aws_vpc.default.id

  ingress {
    description = "WireGuard"
    from_port   = var.wireguard_port
    to_port     = var.wireguard_port
    protocol    = "udp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  dynamic "ingress" {
    for_each = length(var.ssh_allowed_cidr_blocks) > 0 && var.ssh_public_key != "" ? [1] : []
    content {
      description = "SSH for wg scripts (Railway/API)"
      from_port   = 22
      to_port     = 22
      protocol    = "tcp"
      cidr_blocks = var.ssh_allowed_cidr_blocks
    }
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }

  tags = { Name = "${var.project_tag}-wg-sg" }
}

data "aws_vpc" "default" {
  default = true
}

data "aws_availability_zones" "available" {
  state = "available"
}

data "aws_subnet" "default" {
  vpc_id            = data.aws_vpc.default.id
  availability_zone = data.aws_availability_zones.available.names[0]
  default_for_az    = true
}

resource "aws_eip" "wireguard" {
  domain = "vpc"
  tags   = { Name = "${var.project_tag}-wg-eip" }
}

locals {
  user_data = templatefile("${path.module}/templates/cloud-init.sh", {
    aws_region       = var.aws_region
    wireguard_port   = var.wireguard_port
    vpn_server_ip    = cidrhost(var.vpn_subnet_cidr, 1)
    vpn_subnet_cidr  = var.vpn_subnet_cidr
  })
}

resource "aws_instance" "wireguard" {
  ami                    = data.aws_ami.ubuntu.id
  instance_type          = var.instance_type
  subnet_id              = data.aws_subnet.default.id
  vpc_security_group_ids = [aws_security_group.wireguard.id]
  iam_instance_profile   = aws_iam_instance_profile.wireguard.name
  user_data              = local.user_data
  user_data_replace_on_change = true

  key_name = var.ssh_public_key != "" ? aws_key_pair.wireguard[0].key_name : null

  root_block_device {
    volume_size = 12
    volume_type = "gp3"
  }

  tags = {
    Name = "${var.project_tag}-wireguard"
  }

  depends_on = [aws_iam_role_policy.ssm_vpn_params]
}

resource "aws_eip_association" "wireguard" {
  instance_id   = aws_instance.wireguard.id
  allocation_id = aws_eip.wireguard.id
}
