"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { ArrowLeft, Clock, CheckCircle, XCircle, Users, Bell, AlertCircle } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface PendingApproval {
  id: string
  transactionId: string
  accountId: string
  amount: number
  recipient: string
  recipientBank: string
  description: string
  requester: string
  createdAt: string
  approvals: {
    approverId: string
    approverName: string
    approvedAt?: string
    status: "approved" | "rejected" | "pending"
  }[]
  requiredApprovals: number
  status: "pending" | "approved" | "rejected" | "expired"
}

const generateRandomApprovals = () => {
  const approvers = [
    { id: "user_001", name: "Carlos Eduardo Silva", role: "Gerente Financeiro" },
    { id: "user_002", name: "Fernanda Oliveira", role: "Diretora Executiva" },
    { id: "user_003", name: "Roberto Santos", role: "Controller" },
    { id: "user_004", name: "Ana Paula Costa", role: "Gerente Geral" },
    { id: "user_005", name: "Marcos Pereira", role: "Diretor Financeiro" },
  ]

  const getRandomDate = (hoursAgo: number) => {
    const date = new Date()
    date.setHours(date.getHours() - hoursAgo)
    return date.toISOString()
  }

  const generateApprovalList = (requiredCount: number, approvedCount: number) => {
    const shuffledApprovers = [...approvers].sort(() => Math.random() - 0.5)
    const selectedApprovers = shuffledApprovers.slice(0, requiredCount)

    return selectedApprovers.map((approver, index) => {
      if (index < approvedCount) {
        return {
          approverId: approver.id,
          approverName: approver.name,
          approvedAt: getRandomDate(Math.random() * 24 + 1), 
          status: "approved" as const,
        }
      } else {
        return {
          approverId: approver.id,
          approverName: approver.name,
          status: "pending" as const,
        }
      }
    })
  }

  return [
    {
      id: "approval_001",
      transactionId: "txn_001",
      accountId: "acc_001",
      amount: 750.0,
      recipient: "MARIA SILVA SANTOS",
      recipientBank: "BANCO DO BRASIL S.A.",
      description: "Pagamento fornecedor",
      requester: "João Pedro Oliveira",
      createdAt: getRandomDate(2),
      approvals: generateApprovalList(3, 2),
      requiredApprovals: 3,
      status: "pending" as const,
    },
    {
      id: "approval_002",
      transactionId: "txn_002",
      accountId: "acc_001",
      amount: 1250.0,
      recipient: "PEDRO SANTOS LIMA",
      recipientBank: "ITAÚ UNIBANCO S.A.",
      description: "Reembolso despesas",
      requester: "Ana Carolina Costa",
      createdAt: getRandomDate(4),
      approvals: generateApprovalList(2, 2), 
      requiredApprovals: 2,
      status: "approved" as const,
    },
    {
      id: "approval_003",
      transactionId: "txn_003",
      accountId: "acc_001",
      amount: 2800.0,
      recipient: "EMPRESA XYZ LTDA",
      recipientBank: "BRADESCO S.A.",
      description: "Pagamento de serviços",
      requester: "Marcos Silva",
      createdAt: getRandomDate(6),
      approvals: generateApprovalList(4, 1),
      requiredApprovals: 4,
      status: "pending" as const,
    },
    {
      id: "approval_004",
      transactionId: "txn_004",
      accountId: "acc_001",
      amount: 950.0,
      recipient: "FORNECEDOR ABC LTDA",
      recipientBank: "SANTANDER BRASIL S.A.",
      description: "Material de escritório",
      requester: "Patricia Lima",
      createdAt: getRandomDate(8),
      approvals: generateApprovalList(3, 3), 
      requiredApprovals: 3,
      status: "approved" as const,
    },
  ]
}

const mockApprovals: PendingApproval[] = generateRandomApprovals()

export const ApprovalsDashboardScreen = ({
  onViewTransaction,
}: { onViewTransaction?: (transaction: PendingApproval) => void }) => {
  const [selectedTab, setSelectedTab] = useState<"pending" | "completed">("pending")

  const pendingApprovals = mockApprovals.filter((approval) => approval.status === "pending")
  const completedApprovals = mockApprovals.filter((approval) => approval.status !== "pending")

  const formatCurrency = (amount: number) => {
    return amount.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    })
  }

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const getStatusBadge = (approval: PendingApproval) => {
    switch (approval.status) {
      case "pending":
        return (
          <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
            Pendente
          </Badge>
        )
      case "approved":
        return (
          <Badge variant="secondary" className="bg-green-100 text-green-800">
            Aprovado
          </Badge>
        )
      case "rejected":
        return (
          <Badge variant="secondary" className="bg-red-100 text-red-800">
            Rejeitado
          </Badge>
        )
      case "expired":
        return (
          <Badge variant="secondary" className="bg-gray-100 text-gray-800">
            Expirado
          </Badge>
        )
      default:
        return null
    }
  }

  const getApprovalStatusBadge = (approvalItem: PendingApproval["approvals"][0]) => {
    if (approvalItem.status === "approved") {
      return (
        <Badge variant="secondary" className="bg-green-100 text-green-800 text-xs">
          Aprovado
        </Badge>
      )
    } else {
      return (
        <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 text-xs">
          Pendente
        </Badge>
      )
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Central de Aprovações</h1>
          <p className="text-muted-foreground">Gerencie as aprovações de transações PIX</p>
        </div>
        <div className="flex items-center gap-2">
          <Bell className="h-5 w-5 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            {pendingApprovals.length} pendente{pendingApprovals.length !== 1 ? "s" : ""}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-muted p-1 rounded-lg w-fit">
        <Button
          variant={selectedTab === "pending" ? "default" : "ghost"}
          size="sm"
          onClick={() => setSelectedTab("pending")}
          className="relative"
        >
          Pendentes
          {pendingApprovals.length > 0 && (
            <Badge variant="secondary" className="ml-2 bg-primary text-primary-foreground">
              {pendingApprovals.length}
            </Badge>
          )}
        </Button>
        <Button
          variant={selectedTab === "completed" ? "default" : "ghost"}
          size="sm"
          onClick={() => setSelectedTab("completed")}
        >
          Concluídas
        </Button>
      </div>

      {/* Approvals List */}
      <div className="space-y-4">
        {selectedTab === "pending" && (
          <>
            {pendingApprovals.length === 0 ? (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <CheckCircle className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-semibold text-foreground mb-2">Nenhuma aprovação pendente</h3>
                  <p className="text-muted-foreground text-center">
                    Todas as transações foram processadas ou não há transações aguardando aprovação.
                  </p>
                </CardContent>
              </Card>
            ) : (
              pendingApprovals.map((approval) => (
                <Card key={approval.id} className="border-l-4 border-l-yellow-500">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{formatCurrency(approval.amount)}</CardTitle>
                        <CardDescription className="flex items-center gap-2 mt-1">
                          <Clock className="h-4 w-4" />
                          {formatDateTime(approval.createdAt)}
                        </CardDescription>
                      </div>
                      {getStatusBadge(approval)}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Destinatário</p>
                        <p className="font-medium">{approval.recipient}</p>
                        <p className="text-xs text-muted-foreground">{approval.recipientBank}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Solicitante</p>
                        <p className="font-medium">{approval.requester}</p>
                      </div>
                    </div>

                    {approval.description && (
                      <div>
                        <p className="text-muted-foreground text-sm">Descrição</p>
                        <p className="text-sm">{approval.description}</p>
                      </div>
                    )}

                    <div>
                      <p className="text-muted-foreground text-sm mb-2">
                        Aprovações ({approval.approvals.filter((a) => a.status === "approved").length}/
                        {approval.requiredApprovals})
                      </p>
                      <div className="space-y-2">
                        {approval.approvals.map((approvalItem, index) => (
                          <div key={index} className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                            <div className="flex items-center gap-2 text-sm">
                              {approvalItem.status === "approved" ? (
                                <CheckCircle className="h-4 w-4 text-green-600" />
                              ) : (
                                <Clock className="h-4 w-4 text-yellow-600" />
                              )}
                              <span className="font-medium">{approvalItem.approverName}</span>
                              {approvalItem.status === "approved" && approvalItem.approvedAt && (
                                <span className="text-muted-foreground text-xs">
                                  - {formatDateTime(approvalItem.approvedAt)}
                                </span>
                              )}
                            </div>
                            {getApprovalStatusBadge(approvalItem)}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex gap-2 pt-2">
                      <Button size="sm" className="flex-1" onClick={() => onViewTransaction?.(approval)}>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Revisar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </>
        )}

        {selectedTab === "completed" && (
          <>
            {completedApprovals.map((approval) => (
              <Card
                key={approval.id}
                className={`border-l-4 ${
                  approval.status === "approved"
                    ? "border-l-green-500"
                    : approval.status === "rejected"
                      ? "border-l-red-500"
                      : "border-l-gray-500"
                }`}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{formatCurrency(approval.amount)}</CardTitle>
                      <CardDescription className="flex items-center gap-2 mt-1">
                        <Clock className="h-4 w-4" />
                        {formatDateTime(approval.createdAt)}
                      </CardDescription>
                    </div>
                    {getStatusBadge(approval)}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Destinatário</p>
                      <p className="font-medium">{approval.recipient}</p>
                      <p className="text-xs text-muted-foreground">{approval.recipientBank}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Solicitante</p>
                      <p className="font-medium">{approval.requester}</p>
                    </div>
                  </div>

                  <div>
                    <p className="text-muted-foreground text-sm mb-2">Histórico de Aprovações</p>
                    <div className="space-y-2">
                      {approval.approvals.map((approvalItem, index) => (
                        <div key={index} className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                          <div className="flex items-center gap-2 text-sm">
                            {approvalItem.status === "approved" ? (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            ) : (
                              <Clock className="h-4 w-4 text-yellow-600" />
                            )}
                            <span className="font-medium">{approvalItem.approverName}</span>
                            {approvalItem.status === "approved" && approvalItem.approvedAt && (
                              <span className="text-muted-foreground text-xs">
                                - {formatDateTime(approvalItem.approvedAt)}
                              </span>
                            )}
                          </div>
                          {getApprovalStatusBadge(approvalItem)}
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </>
        )}
      </div>
    </div>
  )
}

export const ApprovalRequiredScreen = ({
  formData,
  recipientData,
  onSubmit,
  onBack,
}: {
  formData: { chavePix: string; valor: string; descricao: string }
  recipientData: { name: string; cpf: string; bank: string; keyType: string }
  onSubmit: () => void
  onBack: () => void
}) => {
  return (
    <Card className="shadow-lg border-0">
      <CardHeader className="text-center pb-6">
        <div className="mx-auto w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
          <Users className="h-8 w-8 text-yellow-600" />
        </div>
        <CardTitle className="text-2xl font-bold text-card-foreground">Aprovação Necessária</CardTitle>
        <CardDescription className="text-muted-foreground">
          Esta transação precisa ser aprovada por outros usuários
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Transações a partir de R$ 500,00 em contas empresariais requerem aprovação de múltiplos usuários para maior
            segurança.
          </AlertDescription>
        </Alert>

        <div className="bg-muted p-4 rounded-lg space-y-3">
          <h3 className="font-semibold text-foreground">Detalhes da Transação</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Valor:</span>
              <span className="font-medium">R$ {formData.valor}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Destinatário:</span>
              <span className="font-medium">{recipientData.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Banco:</span>
              <span className="font-medium">{recipientData.bank}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Aprovações necessárias:</span>
              <span className="font-medium">2 de 3 aprovadores</span>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="font-medium text-foreground">Aprovadores</h4>
          <div className="space-y-2">
            <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <span className="text-xs font-medium text-primary-foreground">CE</span>
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">Carlos Eduardo Silva</p>
                <p className="text-xs text-muted-foreground">Gerente Financeiro</p>
              </div>
              <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                Pendente
              </Badge>
            </div>
            <div className="flex items-center gap-3 p-3 bg-muted rounded-lg">
              <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
                <span className="text-xs font-medium text-primary-foreground">FO</span>
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">Fernanda Oliveira</p>
                <p className="text-xs text-muted-foreground">Diretora Executiva</p>
              </div>
              <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                Pendente
              </Badge>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" className="flex-1 bg-transparent" onClick={onBack}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar
          </Button>
          <Button className="flex-1" onClick={onSubmit}>
            Enviar para Aprovação
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export const ApprovalSubmittedScreen = ({
  onViewDashboard,
}: {
  onViewDashboard: () => void
}) => {
  return (
    <Card className="shadow-lg border-0">
      <CardHeader className="text-center pb-6">
        <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
          <Clock className="h-8 w-8 text-blue-600" />
        </div>
        <CardTitle className="text-2xl font-bold text-card-foreground">Enviado para Aprovação</CardTitle>
        <CardDescription className="text-muted-foreground">
          Sua transação foi enviada e está aguardando aprovação
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        <Alert>
          <Bell className="h-4 w-4" />
          <AlertDescription>
            Os aprovadores foram notificados e você receberá uma notificação quando a transação for processada.
          </AlertDescription>
        </Alert>

        <div className="bg-muted p-4 rounded-lg space-y-3">
          <h3 className="font-semibold text-foreground">Resumo da Solicitação</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Protocolo:</span>
              <span className="font-medium font-mono">APV-2024-001234</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Data/Hora:</span>
              <span className="font-medium">{new Date().toLocaleString("pt-BR")}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Status:</span>
              <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
                Aguardando Aprovação
              </Badge>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h4 className="font-medium text-foreground">Próximos Passos</h4>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-medium text-primary-foreground">1</span>
              </div>
              <div>
                <p className="text-sm font-medium">Notificação enviada</p>
                <p className="text-xs text-muted-foreground">Os aprovadores foram notificados por e-mail e push</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-muted rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-medium text-muted-foreground">2</span>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Aguardando aprovações</p>
                <p className="text-xs text-muted-foreground">2 aprovações necessárias de 3 aprovadores</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-6 h-6 bg-muted rounded-full flex items-center justify-center flex-shrink-0 mt-0.5">
                <span className="text-xs font-medium text-muted-foreground">3</span>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Processamento automático</p>
                <p className="text-xs text-muted-foreground">
                  Após aprovação, a transação será processada automaticamente
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" className="flex-1 bg-transparent" onClick={onViewDashboard}>
            Ver Central de Aprovações
          </Button>
          <Button className="flex-1" onClick={() => window.location.reload()}>
            Nova Transação
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export const ApprovalActionScreen = ({
  transaction,
  onApprove,
  onReject,
  onBack,
}: {
  transaction: PendingApproval
  onApprove: (reason?: string) => void
  onReject: (reason?: string) => void
  onBack: () => void
}) => {
  const [action, setAction] = useState<"approve" | "reject" | null>(null)
  const [reason, setReason] = useState("")
  const [isProcessing, setIsProcessing] = useState(false)

  const formatCurrency = (amount: number) => {
    return amount.toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    })
  }

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const handleSubmitAction = async () => {
    if (!action) return

    setIsProcessing(true)

    // Simulate API call delay
    await new Promise((resolve) => setTimeout(resolve, 1500))

    if (action === "approve") {
      onApprove(reason)
    } else {
      onReject(reason)
    }

    setIsProcessing(false)
  }

  const approvedCount = transaction.approvals.filter((a) => a.status === "approved").length
  const pendingCount = transaction.requiredApprovals - approvedCount

  return (
    <Card className="shadow-lg border-0">
      <CardHeader className="text-center pb-6">
        <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
          <Users className="h-8 w-8 text-blue-600" />
        </div>
        <CardTitle className="text-2xl font-bold text-card-foreground">
          {action ? (action === "approve" ? "Aprovar Transação" : "Rejeitar Transação") : "Revisar Transação"}
        </CardTitle>
        <CardDescription className="text-muted-foreground">
          {action ? "Confirme sua decisão sobre esta transação" : "Analise os detalhes e tome uma decisão"}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Transaction Details */}
        <div className="bg-muted/50 rounded-lg p-4 space-y-3">
          <h3 className="font-semibold text-foreground">Detalhes da Transação</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Valor:</span>
              <span className="font-bold text-lg text-primary">{formatCurrency(transaction.amount)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Destinatário:</span>
              <span className="font-medium">{transaction.recipient}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Banco:</span>
              <span className="font-medium">{transaction.recipientBank}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Solicitante:</span>
              <span className="font-medium">{transaction.requester}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Data/Hora:</span>
              <span className="font-medium">{formatDateTime(transaction.createdAt)}</span>
            </div>
            {transaction.description && (
              <div className="flex justify-between">
                <span className="text-muted-foreground">Descrição:</span>
                <span className="font-medium">{transaction.description}</span>
              </div>
            )}
          </div>
        </div>

        {/* Approval Status */}
        <div className="bg-muted/50 rounded-lg p-4 space-y-3">
          <h3 className="font-semibold text-foreground">Status das Aprovações</h3>
          <div className="flex items-center justify-between mb-3">
            <span className="text-sm text-muted-foreground">
              Progresso: {approvedCount}/{transaction.requiredApprovals} aprovações
            </span>
            <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">
              {pendingCount} pendente{pendingCount !== 1 ? "s" : ""}
            </Badge>
          </div>

          <div className="space-y-2">
            {transaction.approvals.map((approval, index) => (
              <div key={index} className="flex items-center justify-between p-2 bg-background rounded-lg">
                <div className="flex items-center gap-2 text-sm">
                  {approval.status === "approved" ? (
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  ) : (
                    <Clock className="h-4 w-4 text-yellow-600" />
                  )}
                  <span className="font-medium">{approval.approverName}</span>
                  {approval.status === "approved" && approval.approvedAt && (
                    <span className="text-muted-foreground text-xs">- {formatDateTime(approval.approvedAt)}</span>
                  )}
                </div>
                <Badge
                  variant="secondary"
                  className={
                    approval.status === "approved"
                      ? "bg-green-100 text-green-800 text-xs"
                      : "bg-yellow-100 text-yellow-800 text-xs"
                  }
                >
                  {approval.status === "approved" ? "Aprovado" : "Pendente"}
                </Badge>
              </div>
            ))}
          </div>
        </div>

        {/* Action Selection */}
        {!action && (
          <div className="space-y-4">
            <h3 className="font-semibold text-foreground">Sua Decisão</h3>
            <div className="grid grid-cols-2 gap-3">
              <Button
                onClick={() => setAction("approve")}
                className="h-16 flex flex-col items-center justify-center gap-2 bg-green-600 hover:bg-green-700"
              >
                <CheckCircle className="h-6 w-6" />
                <span>Aprovar</span>
              </Button>
              <Button
                onClick={() => setAction("reject")}
                variant="destructive"
                className="h-16 flex flex-col items-center justify-center gap-2"
              >
                <XCircle className="h-6 w-6" />
                <span>Rejeitar</span>
              </Button>
            </div>
          </div>
        )}

        {/* Action Confirmation */}
        {action && (
          <div className="space-y-4">
            <Alert className={action === "approve" ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}>
              <AlertCircle className={`h-4 w-4 ${action === "approve" ? "text-green-600" : "text-red-600"}`} />
              <AlertDescription className={action === "approve" ? "text-green-800" : "text-red-800"}>
                {action === "approve"
                  ? "Você está prestes a aprovar esta transação. Ela será processada automaticamente após as aprovações necessárias."
                  : "Você está prestes a rejeitar esta transação. Esta ação não pode ser desfeita."}
              </AlertDescription>
            </Alert>

            <div className="space-y-2">
              <Label htmlFor="reason" className="text-sm font-medium">
                {action === "approve" ? "Comentário (opcional)" : "Motivo da rejeição"}
              </Label>
              <Textarea
                id="reason"
                placeholder={
                  action === "approve"
                    ? "Adicione um comentário sobre sua aprovação..."
                    : "Explique o motivo da rejeição..."
                }
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="min-h-[80px] resize-none"
                maxLength={200}
              />
              <div className="text-xs text-muted-foreground text-right">{reason.length}/200</div>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setAction(null)
                  setReason("")
                }}
                className="flex-1"
                disabled={isProcessing}
              >
                Voltar
              </Button>
              <Button
                onClick={handleSubmitAction}
                disabled={isProcessing || (action === "reject" && !reason.trim())}
                className={`flex-1 ${action === "approve" ? "bg-green-600 hover:bg-green-700" : "bg-red-600 hover:bg-red-700"}`}
              >
                {isProcessing ? (
                  <>
                    <Clock className="mr-2 h-4 w-4 animate-spin" />
                    Processando...
                  </>
                ) : (
                  <>
                    {action === "approve" ? (
                      <>
                        <CheckCircle className="mr-2 h-4 w-4" />
                        Confirmar Aprovação
                      </>
                    ) : (
                      <>
                        <XCircle className="mr-2 h-4 w-4" />
                        Confirmar Rejeição
                      </>
                    )}
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* Back button when no action selected */}
        {!action && (
          <Button variant="outline" onClick={onBack} className="w-full bg-transparent">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Voltar para Lista
          </Button>
        )}
      </CardContent>
    </Card>
  )
}
