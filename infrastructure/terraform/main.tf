# Infraestrutura de produção do InfraObserver na Azure: a mesma que o passo a
# passo do docs/deploy.md cria pelo portal (seções 2 e 3). Uma VM Linux com
# Docker, IP público fixo com nome DNS e firewall só com SSH, HTTP e HTTPS.
# O que roda dentro da VM (containers) é responsabilidade do CD.

locals {
  # O cloud-init cria a pasta da aplicação em /home/azureuser e coloca esse
  # usuário no grupo docker; o CD entra na VM com ele.
  admin_username = "azureuser"
}

resource "azurerm_resource_group" "main" {
  name     = var.resource_group_name
  location = var.location
  tags     = var.tags
}

# Rede

resource "azurerm_virtual_network" "main" {
  name                = "${var.name_prefix}-vnet"
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  address_space       = ["10.0.0.0/16"]
  tags                = var.tags
}

resource "azurerm_subnet" "main" {
  name                 = "default"
  resource_group_name  = azurerm_resource_group.main.name
  virtual_network_name = azurerm_virtual_network.main.name
  address_prefixes     = ["10.0.0.0/24"]
}

# IP fixo: o DNS do domínio (registro A no Registro.br) aponta para ele, e um
# IP dinâmico mudaria quando a VM fosse desligada.
resource "azurerm_public_ip" "main" {
  name                = "${var.name_prefix}-ip"
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  allocation_method   = "Static"
  sku                 = "Standard"
  domain_name_label   = var.dns_label
  tags                = var.tags
}

# Firewall: só o Caddy (80 e 443) e o SSH do deploy (22). O PostgreSQL, a API
# e o Grafana não têm porta aberta: ficam na rede interna do Docker.
resource "azurerm_network_security_group" "main" {
  name                = "${var.name_prefix}-nsg"
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  tags                = var.tags

  security_rule {
    name                       = "SSH"
    priority                   = 300
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "22"
    source_address_prefix      = var.ssh_source_address_prefix
    destination_address_prefix = "*"
  }

  security_rule {
    name                       = "HTTP"
    priority                   = 320
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "80"
    source_address_prefix      = "*"
    destination_address_prefix = "*"
  }

  security_rule {
    name                       = "HTTPS"
    priority                   = 340
    direction                  = "Inbound"
    access                     = "Allow"
    protocol                   = "Tcp"
    source_port_range          = "*"
    destination_port_range     = "443"
    source_address_prefix      = "*"
    destination_address_prefix = "*"
  }
}

resource "azurerm_network_interface" "main" {
  name                = "${var.name_prefix}-nic"
  location            = azurerm_resource_group.main.location
  resource_group_name = azurerm_resource_group.main.name
  tags                = var.tags

  ip_configuration {
    name                          = "ipconfig1"
    subnet_id                     = azurerm_subnet.main.id
    private_ip_address_allocation = "Dynamic"
    public_ip_address_id          = azurerm_public_ip.main.id
  }
}

resource "azurerm_network_interface_security_group_association" "main" {
  network_interface_id      = azurerm_network_interface.main.id
  network_security_group_id = azurerm_network_security_group.main.id
}

# Máquina virtual

resource "azurerm_linux_virtual_machine" "main" {
  name                  = "${var.name_prefix}-vm"
  location              = azurerm_resource_group.main.location
  resource_group_name   = azurerm_resource_group.main.name
  size                  = var.vm_size
  admin_username        = local.admin_username
  network_interface_ids = [azurerm_network_interface.main.id]
  tags                  = var.tags

  # Só chave SSH, sem senha.
  disable_password_authentication = true

  admin_ssh_key {
    username   = local.admin_username
    public_key = file(pathexpand(var.ssh_public_key_path))
  }

  os_disk {
    name                 = "${var.name_prefix}-osdisk"
    caching              = "ReadWrite"
    storage_account_type = "StandardSSD_LRS"
    disk_size_gb         = var.os_disk_size_gb
  }

  source_image_reference {
    publisher = "Canonical"
    offer     = "ubuntu-24_04-lts"
    sku       = "server"
    version   = "latest"
  }

  # O mesmo cloud-init que o portal recebe em "Dados personalizados": instala
  # o Docker, cria a pasta da aplicação e um swap de 2 GB.
  custom_data = base64encode(file("${path.module}/../azure/cloud-init.yml"))

  # Log do console guardado pela Azure, para ver o boot se o SSH não responder.
  boot_diagnostics {}

  lifecycle {
    # O cloud-init só roda no primeiro boot: mudar o arquivo depois não pode
    # apagar e recriar a VM (com o banco dentro).
    ignore_changes = [custom_data]
  }
}
