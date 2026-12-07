output "public_ip" {
  description = "IP público fixo da VM: vai no registro A do domínio (Registro.br)."
  value       = azurerm_public_ip.main.ip_address
}

output "fqdn" {
  description = "Endereço da Azure para a VM: o secret VM_HOST do CD e o SITE_ADDRESS até o domínio próprio apontar para o IP."
  value       = azurerm_public_ip.main.fqdn
}

output "ssh_command" {
  description = "Comando para entrar na VM com a chave do deploy (passo 4 do docs/deploy.md)."
  value       = "ssh -i ~/.ssh/infraobserver_deploy ${local.admin_username}@${azurerm_public_ip.main.fqdn}"
}
