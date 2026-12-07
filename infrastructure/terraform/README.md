# Infraestrutura como código (Terraform)

Esta pasta descreve em Terraform a infraestrutura de produção do InfraObserver na Azure. É a mesma que os passos 2 e 3 do [guia de deploy](../../docs/deploy.md) criam pelo portal: uma VM Ubuntu com Docker, IP público fixo com nome DNS e firewall só com SSH, HTTP e HTTPS. Com ela, o ambiente inteiro sobe de novo com um comando, por exemplo depois de perder a VM ou para criar um ambiente novo.

O que roda dentro da VM (os containers) não fica aqui: é o trabalho do workflow de CD.

## O que é criado

| Recurso | Nome | Detalhe |
|---|---|---|
| Grupo de recursos | `infraobserver-rg` | Chile Central, a região mais próxima do Brasil liberada no Azure for Students |
| Rede virtual e sub-rede | `infraobserver-vnet` / `default` | 10.0.0.0/16 e 10.0.0.0/24 |
| IP público | `infraobserver-ip` | Fixo (Standard), com o nome `infraobserver-bryann.chilecentral.cloudapp.azure.com` |
| Firewall (NSG) | `infraobserver-nsg` | Entrada só nas portas 22, 80 e 443. Banco, API e Grafana não têm porta aberta |
| Placa de rede | `infraobserver-nic` | Liga a VM à sub-rede, ao IP e ao firewall |
| Máquina virtual | `infraobserver-vm` | Standard_B2als_v2 (2 vCPU, 4 GB), Ubuntu 24.04 LTS, disco SSD Standard de 30 GB, login só por chave SSH, com o [cloud-init](../azure/cloud-init.yml) que instala o Docker |

Arquivos:

| Arquivo | Conteúdo |
|---|---|
| `versions.tf` | Versão do Terraform e do provider da Azure (`azurerm` 4.x) |
| `variables.tf` | O que dá para mudar (região, tamanho, rótulo DNS, chave, origem do SSH), com validação |
| `main.tf` | Os recursos |
| `outputs.tf` | IP, endereço da Azure e o comando de SSH |
| `.terraform.lock.hcl` | Versão exata do provider, com os hashes para Windows, Linux e macOS |
| `tests/infra.tftest.hcl` | Testes com o provider simulado |

## Testes

`terraform test` roda os testes de [`tests/infra.tftest.hcl`](tests/infra.tftest.hcl) com o provider da Azure simulado (`mock_provider`): sem conta, sem rede e sem criar nada. Eles conferem que:

- o firewall abre só as portas 22, 80 e 443;
- a VM aceita só login por chave SSH, usa o Ubuntu 24.04 e recebe o cloud-init do Docker;
- o IP é fixo e tem o rótulo DNS usado pelo CD;
- a origem do SSH pode ser restrita a um IP;
- as saídas montam o comando de SSH e o IP do domínio;
- um rótulo DNS ou um tamanho de disco inválidos são recusados.

O CI roda `terraform fmt -check`, `terraform validate` e `terraform test` em todo PR (job **Terraform - Infraestrutura**).

```bash
cd infrastructure/terraform
terraform init -backend=false
terraform fmt -check -recursive
terraform validate
terraform test
```

## Segurança da produção

Nada aqui roda sozinho contra a Azure. O CI só roda `fmt`, `validate` e `test`, com o provider simulado e sem credencial da Azure, e o CD não usa o Terraform. A Azure só é tocada quando alguém roda `terraform apply` na própria máquina, logado com `az login`.

Mesmo nesse caso, a VM atual não corre risco. Os nomes padrão (`infraobserver-rg`, `infraobserver-vm`) são os mesmos da produção, e o provider recusa criar um recurso que já existe e não está no estado do Terraform: o `apply` para no grupo de recursos com o erro "already exists", sem mudar nada. Para um ambiente de teste na mesma assinatura, use outros nomes: `-var="resource_group_name=infraobserver-teste-rg" -var="name_prefix=infraobserver-teste" -var="dns_label=infraobserver-teste"`. Uma VM de teste consome crédito da assinatura: apague com `terraform destroy` ao terminar.

## Criar o ambiente na Azure

Pré-requisitos: [Terraform 1.9 ou mais novo](https://developer.hashicorp.com/terraform/install), [Azure CLI](https://learn.microsoft.com/cli/azure/install-azure-cli) e a chave do deploy criada no passo 1 do guia (`~/.ssh/infraobserver_deploy.pub`).

```bash
az login
export ARM_SUBSCRIPTION_ID=$(az account show --query id -o tsv)   # PowerShell: $env:ARM_SUBSCRIPTION_ID = az account show --query id -o tsv

cd infrastructure/terraform
terraform init
terraform plan      # mostra o que vai ser criado, sem criar nada
terraform apply     # cria (pede confirmação)
terraform output    # IP, endereço da Azure e comando de SSH
```

Para mudar algo, passe a variável: `terraform apply -var="dns_label=outro-nome"`, ou crie um `terraform.tfvars` (fica fora do Git). Para restringir o SSH a um IP: `-var="ssh_source_address_prefix=200.100.50.25/32"`; nesse caso o CD precisa de outro caminho até a VM, porque os runners do GitHub mudam de IP.

Depois do `apply`, o resto segue o guia de deploy:

1. **DNS:** no Registro.br, aponte o registro A de `infraobserver.com.br` para o IP de `terraform output public_ip` (seção 7 do guia).
2. **Servidor:** entre com `terraform output ssh_command` e crie o `.env` (seção 4).
3. **GitHub:** atualize o secret `VM_HOST` com `terraform output fqdn` (seção 5).
4. **Dados:** se for uma recuperação, restaure o último `pg_dump` (seção Operação).
5. **Deploy:** rode o workflow **CD** manualmente (Actions → CD → Run workflow).

O estado (`terraform.tfstate`) fica na máquina de quem rodou e não vai para o Git, porque guarda IPs e IDs da assinatura. Para mais de uma pessoa operando, o próximo passo seria um backend remoto (Azure Storage) com trava.

## A VM que está no ar hoje

A VM de produção atual foi criada pelo portal antes deste código, e o portal escolhe alguns nomes sozinho (a placa de rede, por exemplo, ganha um sufixo aleatório). Por isso este Terraform não gerencia aquela VM: ele recria o mesmo ambiente do zero. Passar a VM atual para o Terraform exigiria importar cada recurso (`terraform import`) e acertar os nomes, uma mudança que pode recriar recursos e não vale o risco para a produção em uso.

Para destruir um ambiente criado por aqui: `terraform destroy`. Isso apaga a VM e o disco, com o banco dentro.
