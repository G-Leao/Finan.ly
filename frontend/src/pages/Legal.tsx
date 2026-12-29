import { useEffect, type ReactNode } from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { Logo } from '../components/ui';

// Versão vigente dos textos abaixo. O cadastro registra o aceite desta
// versão com data, e conta antiga pode aceitar a versão atual na tela
// Privacidade. Ao mudar o texto de forma relevante, eu atualizo a versão.
export const LEGAL_VERSION = '2026-12-29';
export const LEGAL_CONTACT = 'Dev.g.leao@gmail.com';

function Section({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 space-y-3">
      <h2 className="display text-lg font-bold text-white sm:text-xl">{title}</h2>
      <div className="space-y-3 text-[15px] leading-7 text-slate-300">{children}</div>
    </section>
  );
}

function Sub({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="font-semibold text-slate-100">{title}</h3>
      <div className="space-y-2">{children}</div>
    </div>
  );
}

const Ul = ({ children }: { children: ReactNode }) => (
  <ul className="list-disc space-y-1.5 pl-5">{children}</ul>
);

const Mail = () => (
  <a className="break-all font-medium text-cyan-300 underline-offset-2 hover:underline" href={`mailto:${LEGAL_CONTACT}`}>
    {LEGAL_CONTACT}
  </a>
);

export function LegalDocument() {
  return (
    <div className="space-y-9">
      <div className="rounded-2xl border border-cyan-400/20 bg-cyan-400/[.06] p-4 text-[15px] leading-7 text-slate-200">
        <p className="font-semibold text-white">Resumo direto, antes do texto completo</p>
        <Ul>
          <li>O arquivo PDF do extrato fica só na memória durante a leitura e não é guardado.</li>
          <li>As movimentações lidas do PDF e os metadados do extrato ficam guardados na sua conta até você excluir o extrato ou a conta. É assim que o painel, as metas e as comparações funcionam ao longo do tempo.</li>
          <li>Hoje eu não vendo dados, não mostro publicidade, não cobro assinatura e não uso ferramenta de analytics no código do Finanly.</li>
          <li>A inteligência artificial é opcional e só recebe os recortes descritos nesta página, quando está configurada no servidor e você aciona o recurso. Ela pode errar e não substitui a sua conferência.</li>
          <li>Em Privacidade, você baixa uma cópia dos seus dados e exclui a conta com tudo que está nela.</li>
        </Ul>
      </div>

      <div id="privacidade" className="scroll-mt-6 space-y-9">
        <h2 className="display border-b border-white/10 pb-3 text-2xl font-extrabold text-white">Política de Privacidade</h2>

        <Section title="1. Quem responde pelo Finanly">
          <p>
            Eu, Gustavo Leão Mota, mantenho o Finanly como projeto pessoal em desenvolvimento e sou o
            responsável pelo tratamento dos dados pessoais descritos nesta política. Para qualquer assunto
            de privacidade, inclusive exercício de direitos, o contato é <Mail />.
          </p>
          <p>
            Esta política explica, com base no funcionamento real do aplicativo, quais dados eu trato, para
            quais finalidades, com quais serviços eles são compartilhados, por quanto tempo ficam guardados
            e como você exerce os seus direitos. Ela não afirma auditoria externa nem conformidade total
            com a Lei Geral de Proteção de Dados, a LGPD. Se algo aqui não bater com o que você vê no
            aplicativo, me avise pelo contato acima.
          </p>
        </Section>

        <Section title="2. Dados tratados e de onde eles vêm">
          <Sub title="Dados da conta, informados por você no cadastro">
            <Ul>
              <li>Nome de usuário, único no Finanly.</li>
              <li>Nome, opcional.</li>
              <li>E-mail.</li>
              <li>Senha, guardada somente como hash bcrypt com custo 12. Eu não guardo a sua senha em texto puro e não consigo ler a senha original.</li>
              <li>Data e versão do aceite desta política e dos Termos de Uso, no cadastro novo ou quando uma conta antiga registra o aceite.</li>
              <li>Data de criação da conta.</li>
            </Ul>
          </Sub>
          <Sub title="Dados financeiros que você envia ou cria no aplicativo">
            <Ul>
              <li>Metadados de cada extrato importado: nome do arquivo, banco identificado, número de páginas, quantidade de movimentações, quantidade de duplicados, estado da importação, eventual mensagem de erro da leitura, data da importação e hash SHA-256 do arquivo, usado para bloquear a importação repetida do mesmo arquivo na mesma conta.</li>
              <li>Movimentações lidas do extrato ou cadastradas manualmente: data, descrição, valor, tipo, categoria, essencialidade, banco, página de origem quando houver, estado de classificação, confiança da leitura, motivo da direção quando registrado e uma impressão digital da movimentação para evitar duplicidade.</li>
              <li>Metas, regras e preferências de classificação e de direção que você cria ou que nascem das suas correções.</li>
              <li>Histórico de edições das movimentações, com campo alterado, valor anterior, valor novo e data, para permitir desfazer alterações.</li>
            </Ul>
            <p>
              As descrições das movimentações podem conter nomes de pessoas, empresas, chaves ou outros
              textos que já estavam no seu extrato. Eu não peço CPF, endereço, telefone nem senha do seu
              banco, e o Finanly não acessa a sua conta bancária. Você envia o PDF por vontade própria.
            </p>
          </Sub>
          <Sub title="Dados técnicos e de sessão">
            <Ul>
              <li>Token de sessão em formato JWT, válido por 12 horas na conta normal e por 2 horas na demonstração, guardado no armazenamento local do seu navegador.</li>
              <li>Registros técnicos que os provedores de infraestrutura podem gerar ao operar o serviço, como endereço IP, data e hora da requisição e tipo de navegador, conforme as políticas de cada provedor.</li>
              <li>Nos logs de erro da minha API, eu registro o nome do erro, sem os seus dados financeiros.</li>
            </Ul>
          </Sub>
          <Sub title="Conta de demonstração">
            <p>
              A demonstração é isolada das contas reais, usa somente dados fictícios recriados a cada acesso
              e não exige cadastro nem aceite. Não coloque dados reais na demonstração, porque ela é
              compartilhada e os dados dela são apagados e recriados.
            </p>
          </Sub>
        </Section>

        <Section title="3. Finalidades do tratamento">
          <Ul>
            <li>Criar e proteger a sua conta, permitir a entrada e manter a sessão.</li>
            <li>Ler os extratos que você envia, registrar as movimentações e mostrar painel, revisão, metas, regras, comparações e relatórios dentro da sua conta.</li>
            <li>Aprender com as suas correções para classificar melhor as próximas importações da sua própria conta.</li>
            <li>Responder aos recursos de inteligência artificial que você aciona, quando eles estão configurados.</li>
            <li>Permitir exportação dos seus dados e exclusão da sua conta.</li>
            <li>Prevenir abuso, fraude e acesso indevido, limitar tentativas repetidas e corrigir erros do serviço.</li>
            <li>Cumprir obrigação legal ou regulatória e responder a ordem válida de autoridade competente, quando isso acontecer.</li>
          </Ul>
          <p>
            Eu não uso os seus dados financeiros para publicidade, para venda a terceiros ou para montar
            perfil comercial fora do Finanly.
          </p>
        </Section>

        <Section title="4. Bases legais">
          <p>Eu não trato tudo com base em consentimento genérico. As bases principais são estas:</p>
          <Ul>
            <li><strong className="text-slate-100">Execução de contrato e procedimentos preliminares a pedido do titular:</strong> criar a conta, autenticar, importar extratos, guardar as movimentações para o painel funcionar, aplicar as suas regras e metas, exportar dados e excluir a conta quando você pede.</li>
            <li><strong className="text-slate-100">Legítimo interesse:</strong> segurança da conta e do serviço, prevenção de abuso, limite de tentativas e diagnóstico de erros, sempre limitado ao necessário e sem prevalecer sobre os seus direitos.</li>
            <li><strong className="text-slate-100">Cumprimento de obrigação legal ou regulatória e exercício regular de direitos:</strong> quando uma lei ou uma ordem válida exigir guardar, apresentar ou apagar alguma informação.</li>
            <li><strong className="text-slate-100">Consentimento:</strong> somente para finalidade específica que eu venha a pedir de forma separada e destacada. O aceite dos Termos de Uso e desta política registra que você leu as regras do serviço. Ele não é consentimento para publicidade, venda de dados ou qualquer uso novo fora do descrito aqui.</li>
          </Ul>
          <p>
            Quando um tratamento depender de consentimento, você pode revogar pelo contato de privacidade.
            A revogação não apaga automaticamente o que foi tratado antes dela com base válida, e a exclusão
            da conta continua disponível na tela Privacidade.
          </p>
        </Section>

        <Section title="5. O PDF e o que fica guardado">
          <p>
            O arquivo PDF fica somente na memória do servidor durante o envio e a leitura. Ele não é gravado
            em disco nem no banco de dados pelo Finanly.
          </p>
          <p>
            Depois da leitura, ficam guardados no banco de dados da sua conta os metadados do extrato e as
            movimentações descritos na seção 2, incluindo o nome do arquivo e o hash SHA-256 dele. Portanto,
            não é verdade dizer que nada fica retido ou que o Finanly só processa e mostra. Os dados extraídos
            ficam guardados até você excluir o extrato, excluir as movimentações ou excluir a conta, porque o
            painel precisa deles nas próximas visitas.
          </p>
        </Section>

        <Section title="6. Inteligência artificial">
          <p>
            Os recursos de IA são opcionais. Eles só funcionam quando uma chave está configurada no servidor
            e você aciona o recurso, ou quando uma linha ambígua da importação precisa de sugestão de direção.
            Eu uso o Google Gemini primeiro e a OpenAI como reserva, conforme a configuração do servidor.
            Sem chave configurada, o restante do aplicativo continua funcionando com as regras locais e a
            sua revisão manual.
          </p>
          <Sub title="O que cada recurso envia ao provedor de IA">
            <Ul>
              <li><strong className="text-slate-100">Direção na importação:</strong> descrições curtas das linhas ambíguas e o palpite das regras locais. Sem valores, sem datas e sem identificação da sua conta.</li>
              <li><strong className="text-slate-100">Classificação de movimentações pendentes:</strong> o identificador interno da movimentação e uma descrição curta.</li>
              <li><strong className="text-slate-100">Análise:</strong> período analisado, totais, categorias, meses, maiores despesas com data, descrição e valor, padrões recorrentes e até 200 lançamentos resumidos com tipo, descrição de até 40 caracteres, categoria, essencialidade, valor e sinais calculados. Nesses itens resumidos não vai a data exata. Não vai o PDF nem a sua senha.</li>
              <li><strong className="text-slate-100">Chat:</strong> a sua pergunta, o histórico recente da conversa na tela e um contexto resumido com totais, maiores despesas e recorrentes. Na OpenAI, ferramentas equivalentes podem consultar esses mesmos resumos para responder.</li>
            </Ul>
          </Sub>
          <p>
            As descrições enviadas podem conter textos que estavam no seu extrato, inclusive nomes que
            aparecem nele. O tratamento feito pelo provedor de IA segue os termos e a política dele, e eu
            não controlo totalmente a retenção do lado do provedor. Eu envio somente o recorte descrito acima
            para responder ao recurso que você acionou.
          </p>
          <p>
            A IA pode errar categoria, direção, interpretação e conclusão. O resultado não é aconselhamento
            financeiro, contábil, jurídico ou de investimento. Confira as movimentações na tela de revisão e
            as conclusões antes de decidir qualquer coisa com base nelas.
          </p>
        </Section>

        <Section title="7. Compartilhamento e operadores">
          <p>
            Cada conta só acessa os próprios dados no aplicativo. Para o serviço funcionar, os dados passam
            pelos provedores abaixo, cada um na sua função:
          </p>
          <Ul>
            <li><strong className="text-slate-100">Vercel:</strong> hospedagem da interface pública do Finanly.</li>
            <li><strong className="text-slate-100">Render:</strong> hospedagem da API que lê os extratos e responde ao aplicativo.</li>
            <li><strong className="text-slate-100">Neon:</strong> banco de dados PostgreSQL onde ficam conta, extratos, movimentações, metas, regras e histórico.</li>
            <li><strong className="text-slate-100">Google Gemini e OpenAI:</strong> provedores de IA, somente quando o recurso de IA está configurado e é acionado, com os recortes da seção 6.</li>
            <li><strong className="text-slate-100">Google Fonts:</strong> a página carrega as fontes do serviço de fontes do Google, então o seu navegador se conecta a ele ao abrir o Finanly.</li>
          </Ul>
          <p>
            Alguns desses serviços podem processar dados fora do Brasil, conforme a infraestrutura de cada
            provedor. Eu não vendo dados pessoais e não compartilho os seus dados com anunciantes. Fora os
            provedores acima, só compartilho informação se uma lei ou ordem válida de autoridade competente
            exigir, limitado ao que for exigido.
          </p>
        </Section>

        <Section title="8. Cookies e armazenamento no seu aparelho">
          <Ul>
            <li>No código do Finanly não há cookie de publicidade nem ferramenta de analytics.</li>
            <li>O token de sessão fica no armazenamento local do navegador, para você continuar conectado até ele expirar ou você sair. Quem tiver acesso ao seu aparelho desbloqueado pode ter acesso à sessão aberta, então saia da conta em aparelho compartilhado.</li>
            <li>O service worker do aplicativo instalável guarda em cache somente arquivos estáticos do próprio site, como página, logo e ícones. Ele nunca guarda respostas de /api nem de /auth, onde passam os seus dados.</li>
            <li>Os provedores citados na seção 7 podem usar registros técnicos próprios ao entregar a página e as fontes.</li>
          </Ul>
        </Section>

        <Section title="9. Retenção e exclusão">
          <Ul>
            <li>Dados da conta e dados financeiros ficam guardados enquanto a conta existir, ou até você excluir o extrato ou a movimentação correspondente.</li>
            <li>A exclusão da conta na tela Privacidade apaga a conta e, em cascata no banco, extratos, movimentações, metas, regras, preferências, histórico de edições e o registro de aceite. Não dá para desfazer.</li>
            <li>Os dados fictícios da demonstração são apagados e recriados a cada acesso a ela.</li>
            <li>Cópias de segurança e restauração dependem do plano contratado no Neon. Eu não prometo backup automatizado próprio, e uma cópia mantida pelo provedor pode levar o prazo do plano dele para sair de circulação depois da exclusão.</li>
            <li>Registros técnicos dos provedores seguem os prazos de cada provedor.</li>
            <li>Se uma obrigação legal exigir guardar alguma informação por mais tempo, eu guardo somente o exigido e pelo prazo exigido.</li>
          </Ul>
          <p>
            Antes de excluir a conta, baixe a exportação dos seus dados se quiser guardar uma cópia com você.
          </p>
        </Section>

        <Section title="10. Seus direitos e como exercer">
          <p>Nos termos da LGPD, você pode pedir, entre outros direitos previstos em lei:</p>
          <Ul>
            <li>Confirmação de que existe tratamento e acesso aos seus dados.</li>
            <li>Correção de dado incompleto, inexato ou desatualizado.</li>
            <li>Anonimização, bloqueio ou eliminação de dado desnecessário, excessivo ou tratado fora da lei.</li>
            <li>Portabilidade dos dados, observados os segredos comercial e industrial quando aplicáveis.</li>
            <li>Eliminação dos dados tratados com consentimento, quando essa for a base e não houver outra hipótese legal de guarda.</li>
            <li>Informação sobre com quem os dados foram compartilhados.</li>
            <li>Informação sobre a possibilidade de não consentir e as consequências, quando o consentimento for pedido.</li>
            <li>Revogação do consentimento, quando essa for a base do tratamento.</li>
            <li>Revisão de decisão tomada unicamente com base em tratamento automatizado que afete os seus interesses, nos termos da lei. No Finanly, a classificação automática e a IA são sugestões conferíveis e editáveis por você.</li>
            <li>Peticionar perante a Autoridade Nacional de Proteção de Dados, a ANPD.</li>
          </Ul>
          <p>
            No próprio aplicativo, em Privacidade, você baixa a exportação completa em JSON, incluindo o
            registro de aceite, e exclui a conta. Em Movimentações, você exporta as movimentações em CSV e
            corrige categorias e classificações. Para os demais pedidos, escreva para <Mail /> a partir do
            e-mail da conta, se possível. Eu posso pedir informações para confirmar que o pedido é seu antes
            de entregar ou apagar dados, e respondo no prazo razoável e dentro do prazo que a lei exigir.
          </p>
        </Section>

        <Section title="11. Segurança e limites dela">
          <Ul>
            <li>Senha somente como hash bcrypt com custo 12 e sessão com JWT assinado, válido por 12 horas.</li>
            <li>Isolamento por conta: as consultas do aplicativo são feitas para a conta autenticada.</li>
            <li>Helmet nos cabeçalhos de segurança, CORS restrito aos endereços do Finanly, validação de entrada com Zod e limite de tentativas no login e nos recursos de IA.</li>
            <li>PDF somente em memória, logs de erro da API sem dados financeiros e cache do aplicativo instalável somente para arquivos estáticos.</li>
          </Ul>
          <p>
            Nenhum sistema é infalível. Eu não prometo segurança absoluta, disponibilidade contínua nem
            recuperação de dados apagados. A sua parte importa: use senha forte e exclusiva, proteja o seu
            aparelho e o seu e-mail, confira o endereço do site antes de entrar e exporte uma cópia dos seus
            dados de tempos em tempos.
          </p>
        </Section>

        <Section title="12. Incidentes de segurança">
          <p>
            Se eu identificar um incidente que possa afetar os seus dados, eu trabalho para conter o problema,
            entender o alcance e corrigir a causa. Quando a lei exigir ou o risco for relevante, eu comunico a
            ANPD e as pessoas afetadas em prazo razoável, com as informações disponíveis sobre a natureza dos
            dados, o risco e as medidas adotadas. Se você suspeitar de acesso indevido à sua conta, troque a
            senha do seu e-mail, saia da conta nos aparelhos e me avise em <Mail />.
          </p>
        </Section>

        <Section title="13. Menores de idade">
          <p>
            O Finanly foi pensado para pessoas maiores de 18 anos. Menor de idade só deve usar com autorização
            e acompanhamento do responsável legal, no melhor interesse do menor, como manda a LGPD. Se eu souber
            de conta de menor sem essa autorização, posso suspender ou excluir a conta depois de contato com o
            responsável, quando isso for possível.
          </p>
        </Section>

        <Section title="14. Alterações desta política">
          <p>
            Eu posso atualizar esta política quando o aplicativo, os provedores ou a lei mudarem. A versão e a
            data ficam no topo desta página. Mudança relevante é avisada no aplicativo ou pelo e-mail da conta,
            e eu posso pedir um novo aceite da versão atual na tela Privacidade. Se um dia houver cobrança,
            assinatura, publicidade ou venda de dados, esta política e os Termos de Uso precisam ser atualizados
            antes, com aviso prévio e consentimento específico quando a lei exigir. Nada disso existe hoje.
          </p>
        </Section>
      </div>

      <div id="termos" className="scroll-mt-6 space-y-9">
        <h2 className="display border-b border-white/10 pb-3 text-2xl font-extrabold text-white">Termos de Uso</h2>

        <Section title="1. O que é o Finanly">
          <p>
            O Finanly é um projeto pessoal em desenvolvimento, mantido por mim, Gustavo Leão Mota, para ajudar
            você a importar extratos bancários em PDF, revisar as movimentações, organizar categorias e metas e
            enxergar as suas finanças com mais clareza. Hoje o uso é gratuito, sem cobrança, sem assinatura, sem
            publicidade e sem venda de dados.
          </p>
          <p>
            O Finanly não é banco, não é instituição financeira, não movimenta o seu dinheiro, não acessa a sua
            conta bancária e não substitui o extrato oficial da sua instituição.
          </p>
        </Section>

        <Section title="2. Conta e responsabilidade pelo acesso">
          <Ul>
            <li>Para criar conta, você precisa ter 18 anos ou mais, ou autorização e acompanhamento do responsável legal.</li>
            <li>Informe dados verdadeiros e mantenha o e-mail da conta sob o seu controle.</li>
            <li>A senha é pessoal. Você responde pelo uso feito com a sua conta e deve me avisar se suspeitar de acesso indevido.</li>
            <li>A conta de demonstração é pública, compartilhada e só tem dados fictícios. Não coloque dados reais nela.</li>
          </Ul>
        </Section>

        <Section title="3. Uso permitido e uso proibido">
          <p>Você pode usar o Finanly para organizar as suas próprias finanças ou dados que você tem autorização para tratar. É proibido:</p>
          <Ul>
            <li>Enviar extrato ou dado de outra pessoa sem base legal e autorização para isso.</li>
            <li>Tentar acessar conta, dado ou área que não é sua, burlar autenticação, limites de uso ou medidas de segurança.</li>
            <li>Usar o serviço para ato ilícito, fraude, envio de código malicioso ou sobrecarga intencional da infraestrutura.</li>
            <li>Automatizar acessos de forma abusiva ou de um jeito que prejudique o uso por outras pessoas.</li>
            <li>Se passar por outra pessoa ou por conta oficial do Finanly.</li>
          </Ul>
        </Section>

        <Section title="4. Importação, leitura e conferência">
          <p>
            A leitura do PDF é automática e pode errar valor, data, descrição, direção, categoria e
            essencialidade, principalmente em extratos de bancos sem leitor dedicado ou com formato novo.
            Confira tudo na tela de revisão antes de confirmar e corrija o que estiver errado. Os totais do
            painel valem a partir do que ficou registrado na sua conta, e divergência com o banco deve ser
            resolvida pelo extrato oficial da sua instituição.
          </p>
        </Section>

        <Section title="5. Inteligência artificial e decisões suas">
          <p>
            Análise, chat e classificação com IA são recursos opcionais de apoio. A IA pode errar, omitir ponto
            importante ou concluir errado a partir dos dados. Nada no Finanly é recomendação de investimento,
            aconselhamento financeiro profissional, contabilidade ou orientação jurídica. As decisões sobre o
            seu dinheiro são suas, e você deve buscar profissional habilitado quando a decisão exigir.
          </p>
        </Section>

        <Section title="6. Disponibilidade e limites da operação">
          <Ul>
            <li>Hoje a operação usa planos gratuitos ou de baixo custo. O servidor pode dormir e demorar a acordar, e limites dos provedores podem afetar velocidade e disponibilidade.</li>
            <li>Eu não ofereço garantia de disponibilidade contínua, tempo de resposta ou suporte em horário determinado.</li>
            <li>Backup e restauração dependem do plano do Neon. Eu não prometo backup automatizado próprio. Exporte os seus dados se eles forem importantes para você.</li>
            <li>Recursos podem mudar, entrar em manutenção ou ser descontinuados. Quando uma mudança relevante afetar os seus dados, eu aviso no aplicativo ou pelo e-mail da conta quando isso for possível.</li>
          </Ul>
        </Section>

        <Section title="7. Propriedade intelectual e os seus dados">
          <p>
            Os seus dados continuam seus. Ao usar o Finanly, você me autoriza somente a armazenar, processar e
            exibir esses dados para operar o serviço para você, nos termos da Política de Privacidade.
          </p>
          <p>
            O código do Finanly é publicado sob a licença MIT que acompanha o repositório, e o uso do código
            segue aquela licença. O nome Finanly, a identidade visual e os textos do aplicativo não são
            transferidos a você pelo uso do serviço. Contribuição enviada ao repositório público segue a licença
            do projeto.
          </p>
        </Section>

        <Section title="8. Gratuidade hoje e cobrança futura">
          <p>
            Hoje eu não cobro pelo uso, não peço cartão e não mostro publicidade. Se um dia eu criar plano pago
            ou cobrança, isso só vale depois de atualizar estes termos, avisar com antecedência e pedir o seu
            aceite quando necessário. Você poderá excluir a conta antes de qualquer cobrança começar.
          </p>
        </Section>

        <Section title="9. Encerramento e suspensão">
          <Ul>
            <li>Você pode encerrar a sua conta a qualquer momento em Privacidade, excluindo a conta e os dados dela em cascata.</li>
            <li>Eu posso suspender ou encerrar conta que viole estes termos, coloque o serviço ou outras pessoas em risco ou seja usada para ato ilícito. Quando for possível e seguro, eu aviso antes e permito exportar os dados.</li>
            <li>Em caso de urgência de segurança ou ordem legal, a suspensão pode ser imediata.</li>
          </Ul>
        </Section>

        <Section title="10. Responsabilidades">
          <p>
            Eu me esforço para manter o Finanly correto, seguro e disponível dentro dos limites de um projeto
            pessoal em desenvolvimento e dos planos de infraestrutura usados hoje. Na medida permitida pela lei
            brasileira, eu não respondo por decisão tomada só com base em leitura automática ou resposta de IA
            sem a sua conferência, por dado errado que você enviou ou confirmou, por indisponibilidade dos
            provedores ou por perda decorrente de senha compartilhada ou aparelho comprometido.
          </p>
          <p>
            Nada nestes termos exclui responsabilidade que a lei não permita excluir, nem retira direito seu
            como consumidor quando a legislação de consumo for aplicável.
          </p>
        </Section>

        <Section title="11. Alterações, lei aplicável e contato">
          <p>
            Eu posso atualizar estes termos quando o serviço mudar. A versão e a data ficam no topo desta página,
            mudança relevante é avisada no aplicativo ou pelo e-mail da conta e um novo aceite pode ser pedido.
            Se você não concordar com a nova versão, pode exportar os seus dados e excluir a conta.
          </p>
          <p>
            Estes termos e a Política de Privacidade são regidos pela lei brasileira, incluindo a LGPD e o Marco
            Civil da Internet. Antes de qualquer disputa, fale comigo em <Mail /> para tentarmos resolver de forma
            direta. Fica preservado o foro do seu domicílio quando a lei de consumo assim determinar.
          </p>
        </Section>
      </div>
    </div>
  );
}

export default function LegalPage({ section }: { section: 'privacidade' | 'termos' }) {
  useEffect(() => {
    document.title = section === 'termos'
      ? 'Termos de Uso e Privacidade · Finanly'
      : 'Privacidade e Termos de Uso · Finanly';
    const el = document.getElementById(section);
    if (el) el.scrollIntoView();
    return () => { document.title = 'Finanly'; };
  }, [section]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
      <header className="mb-8 space-y-5">
        <div className="flex items-center justify-between gap-4">
          <Logo />
          <a href="/" className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:text-white">
            <ArrowLeft size={16} />Voltar
          </a>
        </div>
        <div className="space-y-2">
          <h1 className="display flex items-start gap-2.5 text-3xl font-extrabold leading-tight text-white sm:text-4xl">
            <ShieldCheck className="mt-1.5 shrink-0 text-cyan-400" size={30} />
            Privacidade e Termos de Uso
          </h1>
          <p className="text-sm leading-6 text-slate-400">
            Versão {LEGAL_VERSION}, vigente desde 29 de dezembro de 2026. Responsável: Gustavo Leão Mota,
            projeto pessoal em desenvolvimento. Contato de privacidade: <Mail />.
          </p>
        </div>
        <nav aria-label="Documentos" className="flex flex-wrap gap-2">
          <a href="#privacidade" className="rounded-full border border-cyan-400/30 px-4 py-2 text-sm font-medium text-cyan-300 transition-colors hover:bg-cyan-400/10">Política de Privacidade</a>
          <a href="#termos" className="rounded-full border border-cyan-400/30 px-4 py-2 text-sm font-medium text-cyan-300 transition-colors hover:bg-cyan-400/10">Termos de Uso</a>
        </nav>
      </header>
      <main className="card p-5 sm:p-8">
        <LegalDocument />
      </main>
      <footer className="mt-6 text-center text-xs leading-5 text-slate-500">
        <p>Finanly, projeto pessoal de Gustavo Leão Mota. Hoje sem cobrança, sem publicidade e sem venda de dados.</p>
      </footer>
    </div>
  );
}
