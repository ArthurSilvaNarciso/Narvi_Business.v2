import Link from "next/link";
import { empresa, OPERADORES, RETENCAO, VERSAO_PRIVACIDADE } from "@/lib/lgpd";

export const metadata = { title: "Política de Privacidade" };
export const dynamic = "force-dynamic";

export default function Page() {
  const e = empresa();
  return (
    <>
      <h1>Política de Privacidade</h1>
      <p>Versão {VERSAO_PRIVACIDADE}. Escrita para ser entendida. Modelo inicial: deve ser revisado por advogado antes do lançamento.</p>

      <h2>1. Quem cuida dos dados</h2>
      <p>
        Controlador: {e.razao}{e.cnpj ? `, CNPJ ${e.cnpj}` : ""}{e.endereco ? `, ${e.endereco}` : ""}. Encarregado (DPO): {e.dpoNome}, {e.dpoEmail}.
      </p>

      <h2>2. Que dados tratamos</h2>
      <ul>
        <li><b>Da conta de quem contrata:</b> nome, e-mail, WhatsApp e senha (guardada só cifrada).</li>
        <li><b>Da pessoa acompanhada:</b> nome, apelido, idade, cidade, telefone, horários das ligações, assuntos de que gosta e remédios cadastrados.</li>
        <li><b>Das ligações:</b> data, duração, a conversa transcrita e o resumo (humor, sono, remédio, alertas).</li>
        <li><b>Dados de saúde</b> (dado pessoal sensível, LGPD art. 5º, II): remédios e se foram tomados, relatos de dor, queda ou mal-estar, humor.</li>
        <li><b>Do celular:</b> o canal de notificação do aparelho (para a Clara tocar) e a data em que foi ativado.</li>
        <li><b>Registros técnicos:</b> data, hora e endereço IP de acessos, exigidos pelo Marco Civil da Internet; registros de consentimento.</li>
      </ul>

      <h2>3. Para que usamos e com qual base legal</h2>
      <ul>
        <li>Fazer as ligações, gerar resumos e alertas: <b>execução do contrato</b> (art. 7º, V) e, para os dados de saúde, <b>consentimento específico</b> da pessoa acompanhada (art. 11, I), dado por ela mesma no celular dela.</li>
        <li>Avisar a família em caso de alerta ou pedido de ajuda: <b>proteção da vida e da incolumidade física</b> (art. 11, II, e).</li>
        <li>Cobrança: <b>execução do contrato</b> (art. 7º, V).</li>
        <li>Guardar registros de acesso por 6 meses: <b>obrigação legal</b> (art. 7º, II; Lei 12.965/2014, art. 15).</li>
        <li>Segurança e prevenção de fraude: <b>legítimo interesse</b> (art. 7º, IX).</li>
      </ul>
      <p>Não vendemos dados. Não usamos dados de saúde para publicidade. As conversas não são usadas para treinar modelos de inteligência artificial.</p>

      <h2>4. A pessoa acompanhada decide</h2>
      <p>Quem contrata declara que conversou com a pessoa acompanhada. Mesmo assim, antes da primeira ligação, ela mesma vê no celular dela que a Clara é uma assistente virtual e o que será contado à família, e escolhe <b>Concordo</b> ou <b>Agora não</b>. Ela pode parar a qualquer momento.</p>

      <h2>5. Inteligência artificial</h2>
      <p>A Clara é uma assistente virtual baseada em inteligência artificial e se apresenta assim. Ela não dá diagnóstico, não orienta dose de remédio e não substitui atendimento médico. Alertas graves são detectados também por regras fixas, que a IA não pode desligar.</p>

      <h2>6. Com quem compartilhamos</h2>
      <p>Só com empresas que fazem o serviço funcionar, sob contrato e com o mínimo necessário:</p>
      <ul>
        {OPERADORES.map((o) => <li key={o.nome}><b>{o.nome}</b>: {o.faz} ({o.onde}).</li>)}
      </ul>
      <p>Algumas ficam fora do Brasil. Essa transferência internacional segue o art. 33 da LGPD, com cláusulas contratuais e medidas de segurança. Familiares que você convidar veem os resumos, nunca a conversa completa.</p>

      <h2>7. Por quanto tempo guardamos</h2>
      <ul>
        {RETENCAO.map((r) => <li key={r.dado}><b>{r.dado}:</b> {r.prazo}.</li>)}
      </ul>

      <h2>8. Segurança</h2>
      <p>Conexão cifrada, senhas guardadas só cifradas, cada família isolada no banco de dados, links de celular guardados só como código cifrado e registros de quem fez o quê. Se houver incidente que traga risco, avisamos você e a ANPD.</p>

      <h2>9. Seus direitos (LGPD art. 18)</h2>
      <p>Confirmar e acessar os dados, corrigir, pedir anonimização ou eliminação, portabilidade, saber com quem compartilhamos, revogar o consentimento e pedir revisão de decisão automatizada. A maioria está pronta no app, em <b>Ajustes → Privacidade e dados</b>. O resto, pela <Link href="/ajuda?tipo=lgpd">Central de ajuda</Link> ou pelo e-mail do encarregado. Respondemos em até 15 dias. Você também pode reclamar à ANPD.</p>

      <h2>10. Cookies</h2>
      <p>Usamos só cookies essenciais: o que mantém você logado e o que identifica o celular ativado. Não usamos cookies de publicidade nem de rastreamento.</p>

      <h2>11. Crianças</h2>
      <p>O serviço é contratado por maiores de 18 anos e não se destina a crianças.</p>

      <h2>12. Mudanças</h2>
      <p>Se esta política mudar, avisamos no app e pedimos um novo aceite quando a mudança for relevante.</p>
    </>
  );
}
