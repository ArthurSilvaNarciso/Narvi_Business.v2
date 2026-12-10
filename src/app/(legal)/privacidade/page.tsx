import { CONTROLADOR, VERSAO_PRIVACIDADE } from "@/lib/lgpd";

export const metadata = { title: "Política de Privacidade" };

export default function Page() {
  return (
    <>
      <h1>Política de Privacidade</h1>
      <p>Versão {VERSAO_PRIVACIDADE}. Este texto é um modelo inicial e deve ser revisado por um advogado antes do lançamento.</p>

      <h2>Quem cuida dos seus dados</h2>
      <p>Controlador: {CONTROLADOR.nome}, {CONTROLADOR.cnpj}. Contato do encarregado (DPO): {CONTROLADOR.email}.</p>

      <h2>Quais dados tratamos</h2>
      <ul>
        <li>Da conta: nome, e-mail, WhatsApp e senha (guardada apenas de forma cifrada).</li>
        <li>Da pessoa acompanhada: nome, apelido, idade, cidade, telefone, horário da ligação, assuntos de interesse e remédios cadastrados pela família.</li>
        <li>Das ligações: data, duração, transcrição da conversa e o resumo gerado.</li>
        <li>Dados de saúde (dado pessoal sensível, art. 5º, II da LGPD): remédios, relatos de dor, queda ou mal-estar e humor.</li>
        <li>Registros técnicos: consentimentos, data e hora, e um identificador cifrado do endereço de internet.</li>
      </ul>

      <h2>Para que usamos</h2>
      <ul>
        <li>Fazer as ligações, gerar os resumos e enviar os alertas para os contatos cadastrados.</li>
        <li>Cobrar a assinatura (o pagamento é processado pelo Mercado Pago; não guardamos dados de cartão).</li>
        <li>Cumprir obrigações legais e proteger a vida e a integridade física da pessoa acompanhada (art. 11, II, alínea e).</li>
      </ul>

      <h2>Base legal e consentimento</h2>
      <p>Os dados de saúde são tratados com consentimento específico e destacado da pessoa acompanhada, registrado pela família no cadastro (art. 11, I). Os demais dados são tratados para executar o contrato (art. 7º, V). Todo aceite fica registrado com data e versão do documento.</p>

      <h2>Com quem compartilhamos</h2>
      <ul>
        <li>Supabase (banco de dados e login), Vercel (hospedagem).</li>
        <li>Anthropic (inteligência artificial que conduz a conversa e escreve o resumo).</li>
        <li>Meta / WhatsApp (envio dos resumos), Mercado Pago (pagamentos).</li>
      </ul>
      <p>Não vendemos dados. Alguns fornecedores processam dados fora do Brasil, com cláusulas de proteção adequadas (art. 33).</p>

      <h2>Seus direitos</h2>
      <p>Você pode, a qualquer momento e direto no app (Ajustes, Privacidade e dados): baixar todos os seus dados, corrigir informações, revogar o envio pelo WhatsApp e excluir a conta com todos os dados. Também pode escrever para {CONTROLADOR.email}.</p>

      <h2>Por quanto tempo guardamos</h2>
      <p>Enquanto a conta estiver ativa. Ao excluir a conta, os dados são apagados imediatamente do banco principal e das cópias de segurança em até 30 dias, salvo obrigação legal.</p>

      <h2>Segurança</h2>
      <p>Conexão sempre cifrada (HTTPS), regras no banco que isolam cada família, senhas cifradas, limite de tentativas de login e registro de auditoria das ações importantes.</p>
    </>
  );
}
