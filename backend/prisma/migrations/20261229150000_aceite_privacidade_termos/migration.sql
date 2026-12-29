-- Registro do aceite da Política de Privacidade e dos Termos de Uso.
-- As colunas nascem anuláveis: contas criadas antes deste registro continuam
-- entrando normalmente e podem aceitar a versão atual na tela Privacidade.
-- Cadastro novo só é criado com aceite da versão vigente e a data fica aqui.
ALTER TABLE "User" ADD COLUMN "termsAcceptedAt" TIMESTAMP(3);
ALTER TABLE "User" ADD COLUMN "termsVersion" TEXT;
