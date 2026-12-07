variable "location" {
  description = "Região da Azure. A assinatura Azure for Students só libera algumas; Chile Central é a mais próxima do Brasil entre elas."
  type        = string
  default     = "chilecentral"
}

variable "resource_group_name" {
  description = "Grupo de recursos que reúne a VM, a rede e o IP."
  type        = string
  default     = "infraobserver-rg"
}

variable "name_prefix" {
  description = "Prefixo dos nomes dos recursos (VM, rede, IP, firewall)."
  type        = string
  default     = "infraobserver"

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{2,30}$", var.name_prefix))
    error_message = "Use de 3 a 31 caracteres: letras minúsculas, números e hífen, começando por letra."
  }
}

variable "vm_size" {
  description = "Tamanho da VM. 4 GB de RAM: a aplicação usa cerca de 350 MB e o Grafana até 1 GB (com 1 GB a VM entrava em swap)."
  type        = string
  default     = "Standard_B2als_v2"
}

variable "os_disk_size_gb" {
  description = "Tamanho do disco do sistema, em GB (imagens Docker, banco e volumes do Prometheus e do Grafana)."
  type        = number
  default     = 30

  validation {
    condition     = var.os_disk_size_gb >= 30
    error_message = "A imagem do Ubuntu precisa de pelo menos 30 GB."
  }
}

variable "dns_label" {
  description = "Rótulo DNS do IP público: vira <rótulo>.<região>.cloudapp.azure.com, o endereço usado pelo SSH do deploy (VM_HOST)."
  type        = string
  default     = "infraobserver-bryann"

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{1,61}[a-z0-9]$", var.dns_label))
    error_message = "Use letras minúsculas, números e hífen, começando por letra e sem terminar em hífen."
  }
}

variable "ssh_public_key_path" {
  description = "Chave pública do deploy (passo 1 do docs/deploy.md). Só a pública: a privada fica nos secrets do GitHub."
  type        = string
  default     = "~/.ssh/infraobserver_deploy.pub"
}

variable "ssh_source_address_prefix" {
  description = "Origem liberada na porta 22. O padrão é qualquer IP, porque os runners do GitHub Actions mudam de IP; o acesso é só por chave."
  type        = string
  default     = "*"
}

variable "tags" {
  description = "Tags aplicadas a todos os recursos."
  type        = map(string)
  default = {
    projeto  = "InfraObserver"
    ambiente = "producao"
  }
}
