variable "aws_profile" {
  description = "Perfil de AWS CLI con acceso a Route 53"
  type        = string
  default     = "default"
}

variable "aws_region" {
  description = "Región de AWS para el proveedor"
  type        = string
  default     = "us-east-1"
}

variable "root_domain" {
  description = "Dominio raíz en AWS Route 53"
  type        = string
  default     = "lapandilladejesusqro.org"
}

variable "vercel_apex_ipv4" {
  description = "Dirección(es) IPv4 Anycast de Vercel para el registro A del dominio raíz"
  type        = list(string)
  default     = ["216.198.79.1"]
}

variable "vercel_www_cname" {
  description = "Destino CNAME asignado por Vercel al proyecto principal (lapandilladejesusqro-org) para www"
  type        = string
  default     = "45acb29349f0b274.vercel-dns-017.com."
}

variable "v2_subdomain" {
  description = "Subdominio para el proyecto v2 (lapandilladejesusqro-org-v2-2xzh)"
  type        = string
  default     = "v2"
}

variable "vercel_v2_cname" {
  description = "Destino CNAME asignado por Vercel al proyecto v2 (lapandilladejesusqro-org-v2-2xzh)"
  type        = string
  default     = "c31f5beb7fc713c2.vercel-dns-017.com."
}

variable "ttl" {
  description = "TTL en segundos para los registros DNS en Route 53"
  type        = number
  default     = 300
}
