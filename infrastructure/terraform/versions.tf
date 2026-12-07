terraform {
  required_version = ">= 1.9"

  required_providers {
    azurerm = {
      source  = "hashicorp/azurerm"
      version = "~> 4.81"
    }
  }
}

# A assinatura vem da variável ARM_SUBSCRIPTION_ID (ver README desta pasta)
# e o login, do Azure CLI (az login). Nenhum segredo fica nos arquivos.
provider "azurerm" {
  features {}
}
