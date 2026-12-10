import Link from "next/link";
import { empresa, VERSAO_TERMOS } from "@/lib/lgpd";
import { PLANOS } from "@/lib/types";

export const metadata = { title: "Termos de Uso" };
export const dynamic = "force-dynamic";

export default function Page() {
  const e = empresa();
  return (
    <>
      <h1>Termos de Uso</h1>
      <p>Versão {VERSAO_TERMOS}. Modelo inicial: deve ser revisado por advogado antes do lançamento.</p>

      <h2>1. Quem somos</h2>
      <p>{e.razao}{e.cnpj ? `, CNPJ ${e.cnpj}` : ""}{e.endereco ? `, ${e.endereco}` : ""}. Contato: {e.email} e <Link href="/ajuda">Central de ajuda</Link>.</p>

      <h2>2. O que é o Tododia</h2>
      <p>Um serviço por assinatura em que a Clara, uma assistente virtual de voz baseada em inteligência artificial, conversa todo dia com a pessoa indicada, pelo celular dela, lembra dos remédios cadastrados e envia resumos e alertas à família.</p>

      <h2>3. O que o Tododia não é</h2>
      <ul>
        <li><b>Não é serviço médico nem de emergência.</b> Em emergência, ligue 192 (SAMU) ou 193 (Bombeiros).</li>
        <li>Não faz diagnóstico, não orienta dose de remédio e não substitui cuidador, médico ou visita da família.</li>
        <li>Depende de celular ligado, com internet e notificações permitidas. Não garantimos que toda ligação ou alerta chegue.</li>
      </ul>

      <h2>4. Quem pode contratar</h2>
      <p>Maiores de 18 anos. Você declara que conversou com a pessoa acompanhada e que ela concorda. Ela também confirma por conta própria no celular dela e pode recusar ou parar a qualquer momento.</p>

      <h2>5. Planos e preços</h2>
      <ul>
        {Object.values(PLANOS).map((p) => <li key={p.nome}><b>{p.nome}</b>: R$ {p.preco} por mês. {p.itens.join("; ")}.</li>)}
      </ul>
      <p>Os 7 primeiros dias são grátis. A cobrança é mensal e automática pelo Mercado Pago (cartão ou Pix). Reajustes são avisados com 30 dias de antecedência.</p>

      <h2>6. Cancelamento e arrependimento</h2>
      <ul>
        <li>Cancele quando quiser em <b>Ajustes → Plano e pagamento</b>, o mesmo lugar onde contratou. Sem multa. Você recebe um protocolo na hora.</li>
        <li><b>Direito de arrependimento</b> (Código de Defesa do Consumidor, art. 49): até 7 dias depois do primeiro pagamento, devolvemos 100% no mesmo meio de pagamento.</li>
        <li>Fora desse prazo, a assinatura vale até o fim do mês já pago e não é renovada.</li>
      </ul>

      <h2>7. Uso correto</h2>
      <p>Não use o serviço para acompanhar alguém sem o conhecimento dessa pessoa, para assediar, nem para tentar enganar ou sobrecarregar o sistema. Podemos suspender contas que façam isso.</p>

      <h2>8. Dados pessoais</h2>
      <p>Tratamos os dados conforme a <Link href="/privacidade">Política de Privacidade</Link> e a LGPD. Você pode baixar ou apagar seus dados a qualquer momento.</p>

      <h2>9. Responsabilidade</h2>
      <p>Respondemos pelos danos que causarmos, nos termos do Código de Defesa do Consumidor. Não respondemos por falhas de internet, do celular, de operadoras ou de serviços de terceiros fora do nosso controle, nem por decisões de saúde tomadas sem orientação profissional.</p>

      <h2>10. Mudanças nestes termos</h2>
      <p>Mudanças relevantes são avisadas no app e pedem novo aceite. Se não concordar, você pode cancelar sem custo.</p>

      <h2>11. Foro</h2>
      <p>Vale a lei brasileira. Eventuais disputas podem ser resolvidas no foro do seu domicílio, como garante o Código de Defesa do Consumidor.</p>
    </>
  );
}
