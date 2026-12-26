output "hosted_zone_id" {
  description = "ID de la zona hospedada en AWS Route 53"
  value       = data.aws_route53_zone.primary.zone_id
}

output "production_url" {
  description = "URL principal del sitio publicado en Vercel (lapandilladejesusqro-org)"
  value       = "https://${var.root_domain}"
}

output "www_url" {
  description = "URL con redirección 308 hacia el dominio raíz"
  value       = "https://www.${var.root_domain}"
}

output "v2_url" {
  description = "URL del segundo proyecto v2 en Vercel (lapandilladejesusqro-org-v2-2xzh)"
  value       = "https://${var.v2_subdomain}.${var.root_domain}"
}

output "dns_targets" {
  description = "Registros DNS gestionados por OpenTofu en Route 53"
  value = {
    apex = {
      fqdn    = aws_route53_record.apex_vercel.fqdn
      type    = aws_route53_record.apex_vercel.type
      records = aws_route53_record.apex_vercel.records
    }
    www = {
      fqdn    = aws_route53_record.www_vercel.fqdn
      type    = aws_route53_record.www_vercel.type
      records = aws_route53_record.www_vercel.records
    }
    v2 = {
      fqdn    = aws_route53_record.v2_vercel.fqdn
      type    = aws_route53_record.v2_vercel.type
      records = aws_route53_record.v2_vercel.records
    }
  }
}
