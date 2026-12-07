# Testes da infraestrutura (terraform test). O provider da Azure é simulado
# (mock_provider): os testes rodam sem conta, sem rede e sem criar nada.
# Eles conferem as decisões que importam para a segurança e para o deploy.

mock_provider "azurerm" {
  # O provider confere o formato dos IDs da Azure mesmo simulado: os recursos
  # ligados por ID recebem um ID no formato real.
  mock_resource "azurerm_subnet" {
    defaults = {
      id = "/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/infraobserver-rg/providers/Microsoft.Network/virtualNetworks/infraobserver-vnet/subnets/default"
    }
  }

  mock_resource "azurerm_public_ip" {
    defaults = {
      id         = "/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/infraobserver-rg/providers/Microsoft.Network/publicIPAddresses/infraobserver-ip"
      ip_address = "20.0.0.10"
      fqdn       = "infraobserver-bryann.chilecentral.cloudapp.azure.com"
    }
  }

  mock_resource "azurerm_network_security_group" {
    defaults = {
      id = "/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/infraobserver-rg/providers/Microsoft.Network/networkSecurityGroups/infraobserver-nsg"
    }
  }

  mock_resource "azurerm_network_interface" {
    defaults = {
      id = "/subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/infraobserver-rg/providers/Microsoft.Network/networkInterfaces/infraobserver-nic"
    }
  }
}

variables {
  # Chave pública gerada só para o teste (a privada foi descartada).
  ssh_public_key_path = "tests/fixtures/deploy.pub"
}

run "vm_de_producao" {
  command = plan

  assert {
    condition     = azurerm_linux_virtual_machine.main.size == "Standard_B2als_v2" && azurerm_resource_group.main.location == "chilecentral"
    error_message = "A VM de produção é a Standard_B2als_v2 (4 GB) em Chile Central."
  }

  assert {
    condition     = azurerm_linux_virtual_machine.main.disable_password_authentication
    error_message = "A VM só pode aceitar login por chave SSH."
  }

  assert {
    condition     = azurerm_linux_virtual_machine.main.admin_username == "azureuser"
    error_message = "O cloud-init e o CD usam o usuário azureuser."
  }

  assert {
    condition     = azurerm_linux_virtual_machine.main.source_image_reference[0].offer == "ubuntu-24_04-lts"
    error_message = "A VM usa o Ubuntu 24.04 LTS."
  }

  assert {
    condition     = strcontains(base64decode(azurerm_linux_virtual_machine.main.custom_data), "get.docker.com")
    error_message = "A VM recebe o cloud-init que instala o Docker."
  }

  assert {
    condition     = azurerm_public_ip.main.allocation_method == "Static" && azurerm_public_ip.main.domain_name_label == "infraobserver-bryann"
    error_message = "O IP público é fixo e tem o rótulo DNS usado pelo CD."
  }

  assert {
    condition     = alltrue([for name, value in azurerm_linux_virtual_machine.main.tags : contains(keys(var.tags), name)]) && azurerm_linux_virtual_machine.main.tags["projeto"] == "InfraObserver"
    error_message = "Os recursos levam as tags do projeto."
  }
}

run "firewall_so_abre_ssh_http_https" {
  command = plan

  assert {
    condition     = join(",", sort([for rule in azurerm_network_security_group.main.security_rule : rule.destination_port_range])) == "22,443,80"
    error_message = "Só as portas 22, 80 e 443 podem estar abertas: banco, API e Grafana ficam na rede interna do Docker."
  }

  assert {
    condition     = alltrue([for rule in azurerm_network_security_group.main.security_rule : rule.direction == "Inbound" && rule.access == "Allow" && rule.protocol == "Tcp"])
    error_message = "As regras liberam só entrada TCP."
  }
}

run "ssh_pode_ser_restrito_a_um_ip" {
  command = plan

  variables {
    ssh_source_address_prefix = "200.100.50.25/32"
  }

  assert {
    condition     = one([for rule in azurerm_network_security_group.main.security_rule : rule.source_address_prefix if rule.destination_port_range == "22"]) == "200.100.50.25/32"
    error_message = "A origem do SSH deve seguir a variável."
  }

  assert {
    condition     = alltrue([for rule in azurerm_network_security_group.main.security_rule : rule.source_address_prefix == "*" if rule.destination_port_range != "22"])
    error_message = "HTTP e HTTPS continuam abertos para todos."
  }
}

run "saidas_para_o_deploy" {
  command = apply

  assert {
    condition     = output.ssh_command == "ssh -i ~/.ssh/infraobserver_deploy azureuser@infraobserver-bryann.chilecentral.cloudapp.azure.com"
    error_message = "A saída ssh_command monta o acesso com a chave do deploy e o endereço da Azure."
  }

  assert {
    condition     = output.public_ip == "20.0.0.10"
    error_message = "A saída public_ip traz o IP para o registro A do domínio."
  }
}

run "rejeita_rotulo_dns_invalido" {
  command = plan

  variables {
    dns_label = "InfraObserver_BR"
  }

  expect_failures = [var.dns_label]
}

run "rejeita_disco_menor_que_a_imagem" {
  command = plan

  variables {
    os_disk_size_gb = 20
  }

  expect_failures = [var.os_disk_size_gb]
}
