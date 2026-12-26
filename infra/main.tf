# Zona hospedada existente en AWS Route 53 para lapandilladejesusqro.org.
# Los registros de correo (MX, SPF/TXT, DKIM) y NS/SOA no se gestionan aquí para no alterarlos.
data "aws_route53_zone" "primary" {
  name         = "${var.root_domain}."
  private_zone = false
}

# Dominio raíz (apex) → proyecto principal en Vercel (lapandilladejesusqro-org)
resource "aws_route53_record" "apex_vercel" {
  zone_id         = data.aws_route53_zone.primary.zone_id
  name            = var.root_domain
  type            = "A"
  ttl             = var.ttl
  records         = var.vercel_apex_ipv4
  allow_overwrite = true
}

# www.lapandilladejesusqro.org → proyecto principal en Vercel (redirección 308 al dominio raíz)
resource "aws_route53_record" "www_vercel" {
  zone_id         = data.aws_route53_zone.primary.zone_id
  name            = "www.${var.root_domain}"
  type            = "CNAME"
  ttl             = var.ttl
  records         = [var.vercel_www_cname]
  allow_overwrite = true
}

# v2.lapandilladejesusqro.org → proyecto v2 manual en Vercel (lapandilladejesusqro-org-v2-2xzh)
resource "aws_route53_record" "v2_vercel" {
  zone_id         = data.aws_route53_zone.primary.zone_id
  name            = "${var.v2_subdomain}.${var.root_domain}"
  type            = "CNAME"
  ttl             = var.ttl
  records         = [var.vercel_v2_cname]
  allow_overwrite = true
}
