import type { ReactNode } from 'react'
import './LegalPage.css'

type Section = { id: string; title: string; content: ReactNode }

const contacts = [
  { name: 'Heitor Chaves Freire', email: 'heitor.chaves147@gmail.com' },
  { name: 'Alerrandro Lima Maia', email: 'elalerrandroads@gmail.com' },
]
const responsibleNames = contacts.map(({ name }) => name).join(' e ')
const contact = (
  <>
    <p>Para dúvidas, pedidos de revisão ou solicitações sobre seus dados, entre em contato com um dos responsáveis.</p>
    {contacts.map(({ name, email }) => (
      <p key={email}><strong>{name}</strong><br /><a href={`mailto:${email}`}>{email}</a></p>
    ))}
  </>
)

const terms: Section[] = [
  {
    id: 'plataforma',
    title: 'Como funciona a plataforma',
    content: <>
      <p>A RedeCamarão aproxima quem produz e quem compra camarão. Qualquer pessoa pode consultar as ofertas disponíveis e os perfis públicos de produtores. Para salvar uma oferta, acessar o contato por WhatsApp ou enviar uma denúncia, entre na sua conta.</p>
      <p>O produtor e o comprador negociam diretamente. A RedeCamarão não recebe o pagamento da compra nem organiza a entrega. Abrir uma conversa ou salvar uma oferta não reserva o produto.</p>
    </>,
  },
  {
    id: 'cadastro',
    title: 'Cadastro e acesso',
    content: <>
      <p>{responsibleNames} são os responsáveis pela RedeCamarão. Ao se cadastrar, escolha o perfil de comprador ou produtor e aceite estes termos. Use informações verdadeiras, mantenha seus dados atualizados e só cadastre uma empresa se tiver autorização para representá-la.</p>
      <p>Guarde sua senha em sigilo e encerre a sessão ao usar um aparelho compartilhado. Se suspeitar de acesso indevido, avise a equipe e proteja também o e-mail vinculado à conta.</p>
    </>,
  },
  {
    id: 'ofertas',
    title: 'Publicação de ofertas',
    content: <>
      <p>Somente produtores podem anunciar. Informe o tipo e o tamanho do camarão, o peso, o preço por quilo, as quantidades mínima e máxima, a localização e as datas de disponibilidade. Atualize ou pause o anúncio quando as condições mudarem ou o estoque acabar.</p>
      <p>Quem anuncia responde pelas informações publicadas e pelas condições de conservação, transporte e comercialização do produto que lhe cabem. Use fotos e textos próprios ou autorizados. Ao publicar, você permite que a RedeCamarão exiba esse conteúdo no perfil e nas ofertas.</p>
    </>,
  },
  {
    id: 'negociacao',
    title: 'Negociação e entrega',
    content: <>
      <p>Antes de pagar, confira a identidade do vendedor e do destinatário do pagamento. Combine por escrito a quantidade, o valor total com frete, o prazo, a forma de entrega ou retirada e as condições de conservação. Guarde o anúncio, as mensagens e os comprovantes.</p>
      <p>Se houver divergência, procure a outra parte e registre o que aconteceu. A denúncia na plataforma permite analisar a oferta ou a conta. Ela não cancela a compra nem gera reembolso automático. Permanecem assegurados os direitos previstos na legislação brasileira, inclusive no <a href="https://www.planalto.gov.br/ccivil_03/leis/l8078compilado.htm">Código de Defesa do Consumidor</a> quando aplicável.</p>
    </>,
  },
  {
    id: 'conduta',
    title: 'Uso responsável',
    content: <>
      <p>Use os contatos dos produtores para tratar das ofertas. É proibido coletar números para listas de publicidade, enviar mensagens em massa, assediar pessoas, divulgar dados de terceiros sem autorização ou se passar por outra pessoa.</p>
      <p>Também são proibidos anúncios falsos, enganosos ou duplicados, tentativas de fraude, manipulação das contagens de interesse e acesso indevido a contas ou informações.</p>
    </>,
  },
  {
    id: 'denuncias',
    title: 'Denúncias e moderação',
    content: <>
      <p>Use “Denunciar oferta” ou “Denunciar conta” para informar um problema. Escolha o motivo, descreva o ocorrido e anexe apenas o necessário. Oculte dados bancários e informações pessoais sem relação com o caso. Guarde o protocolo recebido.</p>
      <p>A equipe pode desativar ou remover ofertas, suspender ou banir contas e reverter medidas quando cabível. A decisão pode ser comunicada por notificação ou e-mail. Para pedir uma revisão, informe a referência da decisão e explique o motivo do pedido.</p>
    </>,
  },
  {
    id: 'contato',
    title: 'Encerramento e atualizações',
    content: <>
      <p>Você pode solicitar o encerramento da conta. Isso não desfaz compromissos já assumidos com outros usuários. Consulte a <a href="/privacidade">Política de Privacidade</a> para entender como tratamos seus dados.</p>
      <p>Quando estes termos mudarem, a nova versão e a data da atualização ficarão disponíveis nesta página.</p>
      {contact}
    </>,
  },
]

const privacy: Section[] = [
  {
    id: 'sobre',
    title: 'Sobre esta política',
    content: <>
      <p>Esta política explica como a RedeCamarão trata os dados de visitantes, compradores e produtores, desde a consulta de uma oferta até o atendimento de uma denúncia.</p>
      <p><strong>{responsibleNames}</strong> são os responsáveis pelo tratamento dos dados pessoais na RedeCamarão.</p>
      {contact}
    </>,
  },
  {
    id: 'cadastro',
    title: 'Dados da conta',
    content: <>
      <p>Usamos nome, CPF ou CNPJ, e-mail e tipo de perfil para identificar a conta, evitar cadastros duplicados e liberar os recursos de comprador ou produtor. Para verificar a senha, guardamos um código criptográfico derivado dela (hash).</p>
      <p>O cadastro também coleta telefone e localização. Usamos a cidade e o estado para situar as ofertas e destacar produtos da sua região. Você pode incluir uma foto no perfil. Produtores também podem informar uma descrição e o horário de atendimento.</p>
    </>,
  },
  {
    id: 'visibilidade',
    title: 'O que outras pessoas veem',
    content: <>
      <p><strong>Sem login,</strong> qualquer pessoa pode ver nome, foto, descrição, localização e horários do produtor, além das fotos, preços, quantidades, datas e demais informações das ofertas públicas. O perfil público não exibe os campos de CPF ou CNPJ, e-mail e telefone.</p>
      <p><strong>Com login,</strong> compradores e produtores podem solicitar o telefone do produtor para abrir uma conversa no WhatsApp. Se você anuncia, informe um número que possa usar para atendimento. Evite incluir dados particulares em fotos ou descrições públicas.</p>
    </>,
  },
  {
    id: 'atividade',
    title: 'Visualizações e contatos',
    content: <>
      <p>Contamos as visualizações de cada oferta. Quando você pede o contato de outro produtor por uma oferta, podemos associar o identificador da sua conta ao da oferta para contar o interesse uma só vez. Esses números ajudam a ordenar os destaques do marketplace.</p>
      <p>Esse registro indica que o contato foi solicitado. A RedeCamarão não recebe o conteúdo da conversa pelo WhatsApp nem sabe por esse registro se a compra foi concluída.</p>
    </>,
  },
  {
    id: 'armazenamento',
    title: 'Cookies e dados no navegador',
    content: <>
      <p>Usamos cookies essenciais para renovar o acesso à conta de usuário ou de administrador. Eles duram até sete dias a partir de cada emissão ou renovação. Se você bloquear esses cookies, pode precisar entrar novamente.</p>
      <p>Os códigos das ofertas salvas ficam no armazenamento local do navegador e podem continuar ali após sair da conta. Em um dispositivo compartilhado, outra pessoa que entre pelo mesmo navegador pode ver essa lista. Remova as ofertas ou limpe os dados do site para apagá-la.</p>
      <p>Durante a sessão da aba, o navegador também guarda uma marca das ofertas vistas para evitar contagens repetidas. Fechar a aba normalmente encerra esse armazenamento.</p>
    </>,
  },
  {
    id: 'moderacao',
    title: 'Segurança e denúncias',
    content: <>
      <p>Para limitar tentativas excessivas de acesso, cadastro e contato, processamos dados como endereço IP, e-mail ou identificador da conta. O controle de frequência usa códigos derivados desses dados. Os links para redefinir a senha, quando enviados, são de uso único e expiram em 15 minutos.</p>
      <p>Ao receber uma denúncia, registramos quem a enviou, a oferta ou conta indicada, o motivo, o relato e os anexos. A equipe de moderação pode consultar essas informações, registrar decisões e enviar avisos. Os anexos não aparecem no anúncio público.</p>
    </>,
  },
  {
    id: 'servicos',
    title: 'Serviços externos',
    content: <>
      <p>A Vercel hospeda a plataforma e processa as requisições de acesso. A Aiven hospeda o banco de dados com cadastros, ofertas, registros de contato, denúncias e anexos.</p>
      <p>A Cloudinary armazena e entrega imagens de perfis e ofertas. Ao carregar uma imagem, o navegador envia dados técnicos, como o IP, ao serviço. A Resend pode receber o endereço de e-mail e o conteúdo das mensagens de moderação e recuperação de acesso.</p>
      <p>Ao abrir o WhatsApp, o link inclui o telefone do produtor e pode incluir uma mensagem sugerida. Ao abrir o Google Maps, o link envia a localização informada pelo produtor. A partir daí, valem também as políticas desses serviços.</p>
      <p>Dependendo da infraestrutura usada pelos prestadores, os dados podem ser processados fora do Brasil. As transferências internacionais estão sujeitas às regras da legislação brasileira.</p>
    </>,
  },
  {
    id: 'bases',
    title: 'Bases legais e conservação',
    content: <>
      <p>Para criar a conta e prestar os serviços que você solicita, tratamos os dados necessários à execução dos termos de uso. Para prevenir abusos, moderar conteúdo e organizar as ofertas por interesse, podemos nos apoiar no legítimo interesse, respeitados os seus direitos e as suas expectativas.</p>
      <p>Mantemos o cadastro enquanto a conta estiver ativa e os anúncios enquanto forem necessários para a gestão das ofertas. Após o encerramento, determinados registros podem precisar ser mantidos pelo tempo necessário para cumprir obrigações legais ou exercer direitos em processos. Excluir a conta não apaga mensagens enviadas diretamente a terceiros.</p>
    </>,
  },
  {
    id: 'direitos',
    title: 'Seus direitos e como exercê-los',
    content: <>
      <p>Após entrar, você pode atualizar seu perfil em <a href="/painel">Minha conta</a>. Também pode pedir gratuitamente a confirmação do tratamento, uma cópia dos seus dados, correções e informações sobre compartilhamento.</p>
      <p>Nos casos previstos na <a href="https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709.htm">Lei Geral de Proteção de Dados (LGPD)</a>, você pode solicitar portabilidade, anonimização, bloqueio ou eliminação, opor-se ao tratamento irregular e revogar o consentimento quando ele for a base usada.</p>
      <p>Para fazer um pedido, identifique sua conta e descreva o que deseja, como corrigir um dado ou encerrar o cadastro. Podemos precisar confirmar sua identidade. Nunca envie sua senha. Se a questão não for resolvida, você pode apresentar uma petição à <a href="https://www.gov.br/anpd/pt-br">ANPD</a>.</p>
      {contact}
    </>,
  },
]

type LegalPageProps = {
  title: string
  isPrivacy: boolean
}

export default function LegalPage({ title, isPrivacy }: LegalPageProps) {
  const sections = isPrivacy ? privacy : terms
  return (
    <main id="main-content" className="legal-page container">
      <header className="legal-heading">
        <h1>{title}</h1>
        <p>Última atualização em <time dateTime="2026-12-13">13 de dezembro de 2026</time></p>
      </header>
      <div className="legal-body">
        <nav className="legal-index" aria-label="Nesta página">
          <h2>Nesta página</h2>
          <ol>
            {sections.map(({ id, title }) => (
              <li key={id}><a href={`#${id}`}>{title}</a></li>
            ))}
          </ol>
        </nav>
        <article aria-label={title}>
          {sections.map(({ id, title, content }, index) => (
            <section key={id} aria-labelledby={id}>
              <h2 id={id}>{index + 1}. {title}</h2>
              {content}
            </section>
          ))}
          <a href="#main-content">Voltar ao topo <span aria-hidden="true">↑</span></a>
        </article>
      </div>
    </main>
  )
}
