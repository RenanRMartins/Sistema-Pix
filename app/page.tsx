"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Shield, CreditCard, ArrowRight, Loader2, AlertCircle, Users } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  ApprovalsDashboardScreen,
  ApprovalRequiredScreen,
  ApprovalSubmittedScreen,
  ApprovalActionScreen,
} from "@/components/screens"

interface DICTResponse {
  status: string
  endToEndId: string
  account: {
    participant: string
    branch: string
    accountNumber: string
    accountType: string
  }
  owner: {
    type: string
    taxId: string
    name: string
  }
  createdAt: string
  keyType: string
}

interface ISPBResponse {
  ispb: string
  name: string
  shortName: string
  participantType: string
  status: string
  pixEnabled: boolean
  createdAt: string
}

interface TransactionReceipt {
  endToEndId: string
  status: string
  dataHora: string
  valor: number
  moeda: string
  pagador: {
    nome: string
    cpfMascarado: string
    instituicao: string
    ispb: string
  }
  recebedor: {
    nome: string
    cpfMascarado: string
    instituicao: string
    ispb: string
    chavePix: string
  }
  descricao: string
  taxaTransacao: number
}

type ErrorType =
  | "DICT_KEY_NOT_FOUND"
  | "INSUFFICIENT_FUNDS"
  | "PARTICIPANT_UNAVAILABLE"
  | "NETWORK_ERROR"
  | "TIMEOUT_ERROR"
  | "INVALID_AMOUNT"
  | "DAILY_LIMIT_EXCEEDED"
  | "AUTHENTICATION_FAILED"
  | "PROCESSING_ERROR"

interface PIXError {
  code: ErrorType
  message: string
  details: string
  availableBalance?: number
  retryable?: boolean
}

interface ApprovalRule {
  id: string
  accountId: string
  minAmount: number
  requiredApprovals: number
  approvers: string[]
  description: string
}

interface PendingApproval {
  id: string
  transactionId: string
  accountId: string
  amount: number
  recipient: string
  description: string
  requester: string
  createdAt: string
  approvals: {
    approverId: string
    approverName: string
    approvedAt: string
    status: "approved" | "rejected"
  }[]
  requiredApprovals: number
  status: "pending" | "approved" | "rejected" | "expired"
}

interface Account {
  id: string
  name: string
  type: "individual" | "corporate"
  hasApprovalRules: boolean
  approvalRules?: ApprovalRule[]
}

const PIXPaymentPage = () => {
  const [formData, setFormData] = useState({
    chavePix: "",
    valor: "",
    descricao: "",
  })

  const [currentStep, setCurrentStep] = useState("form")
  const [isValidating, setIsValidating] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [validationError, setValidationError] = useState("")
  const [authError, setAuthError] = useState("")
  const [systemError, setSystemError] = useState<PIXError | null>(null)
  const [dictData, setDictData] = useState<DICTResponse | null>(null)
  const [ispbData, setISPBData] = useState<ISPBResponse | null>(null)
  const [pixPassword, setPixPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [transactionReceipt, setTransactionReceipt] = useState<TransactionReceipt | null>(null)
  const [currentAccount] = useState<Account>({
    id: "acc_001",
    name: "Conta Empresarial - ACME Corp",
    type: "corporate",
    hasApprovalRules: true,
    approvalRules: [
      {
        id: "rule_001",
        accountId: "acc_001",
        minAmount: 500,
        requiredApprovals: 2,
        approvers: ["user_001", "user_002", "user_003"],
        description: "Transações a partir de R$ 500,00 requerem aprovação",
      },
    ],
  })
  const [recipientData, setRecipientData] = useState({
    name: "",
    cpf: "",
    bank: "",
    keyType: "",
  })
  const [showApprovalsDashboard, setShowApprovalsDashboard] = useState(false)
  const [showApprovalAction, setShowApprovalAction] = useState(false)
  const [selectedTransaction, setSelectedTransaction] = useState<PendingApproval | null>(null)

  const handleValueChange = (value: string) => {
    const numericValue = value.replace(/\D/g, "")
    const formattedValue = (Number(numericValue) / 100).toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    setFormData((prev) => ({ ...prev, valor: formattedValue }))
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }))

    if (validationError) {
      setValidationError("")
    }
    if (systemError) {
      setSystemError(null)
    }
  }

  const validatePixKey = (key: string): { isValid: boolean; type: string } => {
    const cpfRegex = /^\d{11}$/
    if (cpfRegex.test(key.replace(/\D/g, ""))) {
      return { isValid: true, type: "CPF" }
    }

    const cnpjRegex = /^\d{14}$/
    if (cnpjRegex.test(key.replace(/\D/g, ""))) {
      return { isValid: true, type: "CNPJ" }
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (emailRegex.test(key)) {
      return { isValid: true, type: "EMAIL" }
    }

    const phoneRegex = /^\+?55\d{10,11}$/
    if (phoneRegex.test(key.replace(/\D/g, ""))) {
      return { isValid: true, type: "PHONE" }
    }

    if (key.length === 32) {
      return { isValid: true, type: "RANDOM" }
    }

    return { isValid: false, type: "UNKNOWN" }
  }

  const mockDictLookup = async (chavePix: string): Promise<DICTResponse> => {
    await new Promise((resolve) => setTimeout(resolve, 1500))

    const random = Math.random()

    if (random < 0.05) {
      throw new Error("TIMEOUT_ERROR")
    }

    if (random < 0.1) {
      throw new Error("NETWORK_ERROR")
    }

    if (chavePix === "erro@teste.com" || chavePix === "11111111111") {
      throw new Error("DICT_KEY_NOT_FOUND")
    }

    if (chavePix === "usuario.destino@exemplo.com" || validatePixKey(chavePix).isValid) {
      return {
        status: "ACTIVE",
        endToEndId: `E0003816620240823${Date.now().toString().slice(-9)}`,
        account: {
          participant: "60746948",
          branch: "0001",
          accountNumber: "123456789",
          accountType: "CACC",
        },
        owner: {
          type: "NATURAL_PERSON",
          taxId: "12345678901",
          name: "MARIA SILVA SANTOS",
        },
        createdAt: "2024-01-15T10:30:00Z",
        keyType: validatePixKey(chavePix).type,
      }
    }

    throw new Error("DICT_KEY_NOT_FOUND")
  }

  const mockISPBLookup = async (ispb: string): Promise<ISPBResponse> => {
    await new Promise((resolve) => setTimeout(resolve, 800))

    const random = Math.random()

    if (random < 0.05) {
      throw new Error("PARTICIPANT_UNAVAILABLE")
    }

    return {
      ispb: "60746948",
      name: "BANCO DO BRASIL S.A.",
      shortName: "BB",
      participantType: "DIRECT",
      status: "ACTIVE",
      pixEnabled: true,
      createdAt: "2020-11-16T00:00:00Z",
    }
  }

  const mockProcessPayment = async (): Promise<TransactionReceipt> => {
    await new Promise((resolve) => setTimeout(resolve, 3000))

    const random = Math.random()
    const amount = Number.parseFloat(formData.valor.replace(/\./g, "").replace(",", "."))

    if (amount > 1000) {
      throw new Error("INSUFFICIENT_FUNDS")
    }

    if (amount > 5000) {
      throw new Error("DAILY_LIMIT_EXCEEDED")
    }

    if (random < 0.02) {
      throw new Error("PROCESSING_ERROR")
    }

    const payerData = {
      name: "JOÃO PEDRO OLIVEIRA",
      cpf: "12345678978",
      institution: "NUBANK S.A.",
      branch: "0001",
      account: "987654321",
    }

    return {
      endToEndId: dictData?.endToEndId || `E0003816620240823${Date.now().toString().slice(-9)}`,
      status: "CONCLUIDO",
      dataHora: new Date().toISOString(),
      valor: amount,
      moeda: "BRL",
      pagador: {
        nome: payerData.name,
        cpfMascarado: payerData.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4"),
        instituicao: payerData.institution,
        ispb: "00038166",
      },
      recebedor: {
        nome: dictData?.owner.name || "",
        cpfMascarado: dictData?.owner.taxId.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4") || "",
        instituicao: ispbData?.name || "",
        ispb: ispbData?.ispb || "",
        chavePix: formData.chavePix,
      },
      descricao: formData.descricao,
      taxaTransacao: 0.0,
    }
  }

  const mapErrorToPIXError = (errorMessage: string): PIXError => {
    switch (errorMessage) {
      case "DICT_KEY_NOT_FOUND":
        return {
          code: "DICT_KEY_NOT_FOUND",
          message: "Chave PIX não encontrada",
          details:
            "A chave informada não está cadastrada no sistema PIX. Verifique se digitou corretamente ou solicite ao destinatário uma chave válida.",
          retryable: true,
        }
      case "INSUFFICIENT_FUNDS":
        return {
          code: "INSUFFICIENT_FUNDS",
          message: "Saldo insuficiente",
          details: "Saldo disponível insuficiente para esta transação",
          availableBalance: 89.5,
          retryable: false,
        }
      case "PARTICIPANT_UNAVAILABLE":
        return {
          code: "PARTICIPANT_UNAVAILABLE",
          message: "Instituição temporariamente indisponível",
          details: "O banco do destinatário está temporariamente indisponível. Tente novamente em alguns minutos.",
          retryable: true,
        }
      case "NETWORK_ERROR":
        return {
          code: "NETWORK_ERROR",
          message: "Erro de conexão",
          details: "Não foi possível conectar com o sistema PIX. Verifique sua conexão e tente novamente.",
          retryable: true,
        }
      case "TIMEOUT_ERROR":
        return {
          code: "TIMEOUT_ERROR",
          message: "Tempo limite excedido",
          details: "A operação demorou mais que o esperado. Tente novamente.",
          retryable: true,
        }
      case "DAILY_LIMIT_EXCEEDED":
        return {
          code: "DAILY_LIMIT_EXCEEDED",
          message: "Limite diário excedido",
          details: "O valor excede seu limite diário para transações PIX. Tente um valor menor ou aguarde até amanhã.",
          retryable: false,
        }
      case "PROCESSING_ERROR":
        return {
          code: "PROCESSING_ERROR",
          message: "Erro no processamento",
          details: "Ocorreu um erro interno durante o processamento. Tente novamente em alguns minutos.",
          retryable: true,
        }
      default:
        return {
          code: "PROCESSING_ERROR",
          message: "Erro inesperado",
          details: "Ocorreu um erro inesperado. Tente novamente.",
          retryable: true,
        }
    }
  }

  const handleContinue = async () => {
    if (!formData.chavePix || !formData.valor) {
      setValidationError("Por favor, preencha todos os campos obrigatórios")
      return
    }

    const numericValue = Number.parseFloat(formData.valor.replace(/\./g, "").replace(",", "."))
    if (isNaN(numericValue) || numericValue <= 0) {
      setValidationError("Por favor, insira um valor válido")
      return
    }

    const keyValidation = validatePixKey(formData.chavePix)
    if (!keyValidation.isValid) {
      setValidationError("Chave PIX inválida")
      return
    }

    setIsValidating(true)
    setValidationError("")

    try {
      const dictResponse = await mockDictLookup(formData.chavePix)
      const ispbResponse = await mockISPBLookup(dictResponse.account.participant)

      setDictData(dictResponse)
      setISPBData(ispbResponse)

      setRecipientData({
        name: dictResponse.owner.name,
        cpf: dictResponse.owner.taxId,
        bank: ispbResponse.name,
        keyType: keyValidation.type,
      })

      setCurrentStep("recipient")
    } catch (error: any) {
      setSystemError(mapErrorToPIXError(error.message))
      setCurrentStep("error")
    } finally {
      setIsValidating(false)
    }
  }

  const handleSubmitForApproval = () => {
    setCurrentStep("approval-submitted")
  }

  const handleViewTransactionForApproval = (transaction: PendingApproval) => {
    setSelectedTransaction(transaction)
    setShowApprovalAction(true)
  }

  const handleApprovalAction = (action: "approve" | "reject", reason?: string) => {
    console.log(`Transaction ${action}ed:`, selectedTransaction?.id, reason)
    // Here you would typically make an API call to approve/reject the transaction
    setShowApprovalAction(false)
    setSelectedTransaction(null)
    // Optionally refresh the approvals dashboard
  }

  if (showApprovalAction && selectedTransaction) {
    return (
      <div className="min-h-screen bg-background">
        <header className="bg-primary text-primary-foreground shadow-sm">
          <div className="max-w-4xl mx-auto px-4 py-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <CreditCard className="h-6 w-6" />
                <h1 className="text-xl font-semibold">PIX</h1>
              </div>
              <div className="flex items-center gap-1 text-sm opacity-90">
                <Shield className="h-4 w-4" />
                <span>Protegido pelo Banco Central</span>
              </div>
            </div>
          </div>
        </header>
        <main className="max-w-md mx-auto px-4 py-8">
          <ApprovalActionScreen
            transaction={selectedTransaction}
            onApprove={(reason) => handleApprovalAction("approve", reason)}
            onReject={(reason) => handleApprovalAction("reject", reason)}
            onBack={() => setShowApprovalAction(false)}
          />
        </main>
      </div>
    )
  }

  if (showApprovalsDashboard) {
    return (
      <div className="min-h-screen bg-background">
        <header className="bg-primary text-primary-foreground shadow-sm">
          <div className="max-w-4xl mx-auto px-4 py-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                <CreditCard className="h-6 w-6" />
                <h1 className="text-xl font-semibold">PIX</h1>
              </div>
              <div className="flex items-center gap-1 text-sm opacity-90">
                <Shield className="h-4 w-4" />
                <span>Protegido pelo Banco Central</span>
              </div>
            </div>
          </div>
        </header>
        <main className="max-w-4xl mx-auto px-4 py-8">
          <ApprovalsDashboardScreen onViewTransaction={handleViewTransactionForApproval} />
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-primary text-primary-foreground shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <CreditCard className="h-6 w-6" />
              <h1 className="text-xl font-semibold">PIX</h1>
            </div>
            <div className="flex items-center gap-1 text-sm opacity-90">
              <Shield className="h-4 w-4" />
              <span>Protegido pelo Banco Central</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 py-8">
        {currentStep === "form" && (
          <Card className="shadow-lg border-0">
            <CardHeader className="text-center pb-6">
              <CardTitle className="text-2xl font-bold text-card-foreground">Fazer PIX</CardTitle>
              <CardDescription className="text-muted-foreground">
                Envie dinheiro de forma rápida e segura
              </CardDescription>
              {currentAccount.hasApprovalRules && (
                <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center gap-2 text-blue-800">
                    <Users className="h-4 w-4" />
                    <span className="text-sm font-medium">{currentAccount.name}</span>
                  </div>
                  <p className="text-xs text-blue-600 mt-1">Transações a partir de R$ 500,00 requerem aprovação</p>
                </div>
              )}
            </CardHeader>

            <CardContent className="space-y-6">
              {validationError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{validationError}</AlertDescription>
                </Alert>
              )}

              {systemError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{systemError.details}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="chavePix" className="text-sm font-medium text-foreground">
                  Chave PIX
                </Label>
                <Input
                  id="chavePix"
                  type="text"
                  placeholder="E-mail, CPF, telefone ou chave aleatória"
                  value={formData.chavePix}
                  onChange={(e) => handleInputChange("chavePix", e.target.value)}
                  className="h-12 text-base bg-input border-border focus:ring-2 focus:ring-ring"
                  disabled={isValidating}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="valor" className="text-sm font-medium text-foreground">
                  Valor (R$)
                </Label>
                <Input
                  id="valor"
                  type="text"
                  placeholder="0,00"
                  value={formData.valor}
                  onChange={(e) => handleValueChange(e.target.value)}
                  className="h-12 text-base bg-input border-border focus:ring-2 focus:ring-ring"
                  disabled={isValidating}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="descricao" className="text-sm font-medium text-foreground">
                  Descrição (opcional)
                </Label>
                <Textarea
                  id="descricao"
                  placeholder="Para que é este pagamento?"
                  value={formData.descricao}
                  onChange={(e) => handleInputChange("descricao", e.target.value)}
                  className="min-h-[80px] text-base bg-input border-border focus:ring-2 focus:ring-ring resize-none"
                  maxLength={140}
                  disabled={isValidating}
                />
                <div className="text-xs text-muted-foreground text-right">{formData.descricao.length}/140</div>
              </div>

              <Button
                onClick={handleContinue}
                disabled={!formData.chavePix || !formData.valor || isValidating}
                className="w-full h-12 text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
              >
                {isValidating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Validando chave PIX...
                  </>
                ) : (
                  <>
                    Continuar
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>

              <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground pt-4">
                <Shield className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
                <div className="text-sm text-muted-foreground">
                  <p className="font-medium text-foreground mb-1">Segurança PIX</p>
                  <p>
                    Suas transações são protegidas pelo Sistema de Pagamentos Instantâneos do Banco Central do Brasil.
                    Verifique sempre os dados antes de confirmar.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {currentStep === "recipient" && (
          <Card className="shadow-lg border-0">
            <CardHeader className="text-center pb-6">
              <CardTitle className="text-2xl font-bold text-card-foreground">Confirmar Destinatário</CardTitle>
              <CardDescription className="text-muted-foreground">
                Verifique os dados do destinatário antes de continuar
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-6">
              <div className="bg-muted/50 rounded-lg p-4 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-muted-foreground">Nome</span>
                  <span className="text-sm font-semibold text-foreground">{recipientData.name}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-muted-foreground">CPF</span>
                  <span className="text-sm font-semibold text-foreground">
                    {recipientData.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")}
                  </span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-muted-foreground">Banco</span>
                  <span className="text-sm font-semibold text-foreground">{recipientData.bank}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-muted-foreground">Chave PIX</span>
                  <span className="text-sm font-semibold text-foreground">{formData.chavePix}</span>
                </div>
              </div>

              <div className="bg-primary/5 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-medium text-foreground">Valor</span>
                  <span className="text-2xl font-bold text-primary">R$ {formData.valor}</span>
                </div>
                {formData.descricao && (
                  <div className="mt-2">
                    <span className="text-sm font-medium text-muted-foreground">Descrição: </span>
                    <span className="text-sm text-foreground">{formData.descricao}</span>
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep("form")}
                  className="flex-1 h-12 text-base font-semibold"
                >
                  Voltar
                </Button>
                <Button
                  onClick={() => {
                    const numericValue = Number.parseFloat(formData.valor.replace(",", "."))
                    if (currentAccount.hasApprovalRules && numericValue >= 500) {
                      setCurrentStep("approval-required")
                    } else {
                      setCurrentStep("review")
                    }
                  }}
                  className="flex-1 h-12 text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  Continuar
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>

              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-sm">
                  Confira cuidadosamente os dados do destinatário. Transações PIX são instantâneas e irreversíveis.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        )}

        {currentStep === "approval-required" && (
          <ApprovalRequiredScreen
            formData={formData}
            recipientData={recipientData}
            onSubmit={handleSubmitForApproval}
            onBack={() => setCurrentStep("recipient")}
          />
        )}

        {currentStep === "approval-submitted" && (
          <ApprovalSubmittedScreen onViewDashboard={() => setShowApprovalsDashboard(true)} />
        )}

        {currentStep === "review" && (
          <Card className="shadow-lg border-0">
            <CardHeader className="text-center pb-6">
              <CardTitle className="text-2xl font-bold text-card-foreground">Revisar Pagamento</CardTitle>
              <CardDescription className="text-muted-foreground">
                Confirme os detalhes da sua transação PIX
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-6">
              <div className="bg-primary/5 rounded-lg p-4 text-center">
                <div className="text-3xl font-bold text-primary mb-2">R$ {formData.valor}</div>
                <div className="text-sm text-muted-foreground">Valor da transferência</div>
              </div>

              <div className="space-y-4">
                <div className="bg-muted/50 rounded-lg p-4">
                  <h3 className="font-semibold text-foreground mb-3">Destinatário</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Nome</span>
                      <span className="text-sm font-medium text-foreground">{recipientData.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">CPF</span>
                      <span className="text-sm font-medium text-foreground">
                        {recipientData.cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4")}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Banco</span>
                      <span className="text-sm font-medium text-foreground">{recipientData.bank}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-muted/50 rounded-lg p-4">
                  <h3 className="font-semibold text-foreground mb-3">Remetente</h3>
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Nome</span>
                      <span className="text-sm font-medium text-foreground">JOÃO PEDRO OLIVEIRA</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">CPF</span>
                      <span className="text-sm font-medium text-foreground">123.456.789-78</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Banco</span>
                      <span className="text-sm font-medium text-foreground">NUBANK S.A.</span>
                    </div>
                  </div>
                </div>

                <div className="bg-muted/50 rounded-lg p-4">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Chave PIX</span>
                      <span className="text-sm font-medium text-foreground">{formData.chavePix}</span>
                    </div>
                    {formData.descricao && (
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Descrição</span>
                        <span className="text-sm font-medium text-foreground">{formData.descricao}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Data/Hora</span>
                      <span className="text-sm font-medium text-foreground">{new Date().toLocaleString("pt-BR")}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep("recipient")}
                  className="flex-1 h-12 text-base font-semibold"
                >
                  Voltar
                </Button>
                <Button
                  onClick={() => setCurrentStep("confirm")}
                  className="flex-1 h-12 text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  Confirmar
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>

              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-sm">
                  <strong>Atenção:</strong> Transações PIX são instantâneas e irreversíveis. Confira todos os dados
                  antes de prosseguir.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        )}

        {currentStep === "confirm" && (
          <Card className="shadow-lg border-0">
            <CardHeader className="text-center pb-6">
              <CardTitle className="text-2xl font-bold text-card-foreground">Confirmar Transação</CardTitle>
              <CardDescription className="text-muted-foreground">
                Digite sua senha para autorizar o pagamento
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-6">
              <div className="bg-primary/5 rounded-lg p-4 text-center">
                <div className="text-2xl font-bold text-primary mb-1">R$ {formData.valor}</div>
                <div className="text-sm text-muted-foreground">para {recipientData.name}</div>
              </div>

              {authError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{authError}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-foreground">
                  Senha de autorização
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Digite sua senha"
                    value={pixPassword}
                    onChange={(e) => setPixPassword(e.target.value)}
                    className="h-12 text-base bg-input border-border focus:ring-2 focus:ring-ring pr-12"
                    disabled={isProcessing}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="absolute right-0 top-0 h-12 px-3 py-2 hover:bg-transparent"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={isProcessing}
                  >
                    {showPassword ? "Ocultar" : "Mostrar"}
                  </Button>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep("review")}
                  disabled={isProcessing}
                  className="flex-1 h-12 text-base font-semibold"
                >
                  Voltar
                </Button>
                <Button
                  onClick={async () => {
                    if (!pixPassword || pixPassword.length < 4) {
                      setAuthError("Senha deve ter pelo menos 4 caracteres")
                      return
                    }

                    setIsProcessing(true)
                    setAuthError("")
                    setCurrentStep("processing")

                    try {
                      const receipt = await mockProcessPayment()
                      setTransactionReceipt(receipt)
                      setCurrentStep("success")
                    } catch (error: any) {
                      setSystemError(mapErrorToPIXError(error.message))
                      setCurrentStep("error")
                    } finally {
                      setIsProcessing(false)
                    }
                  }}
                  disabled={!pixPassword || isProcessing}
                  className="flex-1 h-12 text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Processando...
                    </>
                  ) : (
                    "Autorizar Pagamento"
                  )}
                </Button>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="flex items-start gap-2">
                  <AlertCircle className="h-4 w-4 text-yellow-600 mt-0.5 flex-shrink-0" />
                  <div className="text-sm text-yellow-800">
                    <p className="font-medium mb-1">Importante</p>
                    <p>Esta transação será processada imediatamente e não poderá ser cancelada após a confirmação.</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {currentStep === "processing" && (
          <Card className="shadow-lg border-0">
            <CardContent className="py-12 text-center">
              <div className="flex flex-col items-center space-y-4">
                <Loader2 className="h-12 w-12 animate-spin text-primary" />
                <div>
                  <h3 className="text-xl font-semibold text-foreground mb-2">Processando PIX</h3>
                  <p className="text-muted-foreground">Aguarde enquanto processamos sua transação...</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {currentStep === "success" && transactionReceipt && (
          <Card className="shadow-lg border-0">
            <CardHeader className="text-center pb-6">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                  <div className="w-3 h-6 border-r-2 border-b-2 border-white transform rotate-45 -mt-1"></div>
                </div>
              </div>
              <CardTitle className="text-2xl font-bold text-green-600">PIX Realizado com Sucesso!</CardTitle>
              <CardDescription className="text-muted-foreground">
                Sua transação foi processada com sucesso
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                <div className="text-3xl font-bold text-green-600 mb-2">
                  R${" "}
                  {transactionReceipt.valor.toLocaleString("pt-BR", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
                <div className="text-sm text-green-700">Transferido com sucesso</div>
              </div>

              <div className="space-y-4">
                <div className="bg-muted/50 rounded-lg p-4">
                  <h3 className="font-semibold text-foreground mb-3">Comprovante</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">ID da transação</span>
                      <span className="font-mono text-foreground">{transactionReceipt.endToEndId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Data/Hora</span>
                      <span className="text-foreground">
                        {new Date(transactionReceipt.dataHora).toLocaleString("pt-BR")}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Status</span>
                      <span className="text-green-600 font-medium">{transactionReceipt.status}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-muted/50 rounded-lg p-4">
                  <h3 className="font-semibold text-foreground mb-3">Destinatário</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Nome</span>
                      <span className="text-foreground">{transactionReceipt.recebedor.nome}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">CPF</span>
                      <span className="text-foreground">{transactionReceipt.recebedor.cpfMascarado}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Instituição</span>
                      <span className="text-foreground">{transactionReceipt.recebedor.instituicao}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    // Reset form
                    setFormData({ chavePix: "", valor: "", descricao: "" })
                    setCurrentStep("form")
                    setPixPassword("")
                    setTransactionReceipt(null)
                  }}
                  className="flex-1 h-12 text-base font-semibold"
                >
                  Novo PIX
                </Button>
                <Button
                  onClick={() => {
                    // Here you would implement sharing functionality
                    console.log("Compartilhar comprovante")
                  }}
                  className="flex-1 h-12 text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  Compartilhar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {currentStep === "error" && (
          <Card className="shadow-lg border-0">
            <CardHeader className="text-center pb-6">
              <CardTitle className="text-2xl font-bold text-red-600">Erro ao Processar PIX</CardTitle>
              <CardDescription className="text-muted-foreground">
                Ocorreu um erro ao processar sua transação PIX.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {systemError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{systemError.details}</AlertDescription>
                </Alert>
              )}
              <div className="flex gap-3">
                <Button
                  variant="outline"
                  onClick={() => setCurrentStep("form")}
                  className="flex-1 h-12 text-base font-semibold"
                >
                  Tentar Novamente
                </Button>
                <Button
                  onClick={() => setCurrentStep("form")}
                  className="flex-1 h-12 text-base font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  Voltar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}

export default PIXPaymentPage
