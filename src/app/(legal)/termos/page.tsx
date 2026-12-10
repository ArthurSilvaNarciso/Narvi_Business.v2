import { CONTROLADOR, VERSAO_TERMOS } from "@/lib/lgpd";

export const metadata = { title: "Termos de Uso" };

export default function Page() {
  return (
    <>
      <h1>Termos de Uso</h1>
      <p>Versão {VERSAO_TERMOS}. Modelo inicial, a ser revisado por um advogado antes do lançamento.</p>

      <h2>O serviço</h2>
      <p>O Tododia, oferecido por {CONTROLADOR.nome}, faz ligações diárias com uma assistente de voz baseada em inteligência artificial (a Clara) para a pessoa indicada pelo assinante, e envia resumos e alertas aos contatos cadastrados.</p>

      <h2>O que o serviço não é</h2>
      <ul>
        <li>Não é serviço de emergência, não faz diagnóstico e não substitui médico, enfermeiro ou cuidador. Em emergência, ligue 192 (SAMU).</li>
        <li>A Clara não orienta, altera ou sugere doses de medicamentos. Ela apenas lembra os remédios cadastrados pela família.</li>
        <li>A inteligência artificial pode errar. Os resumos são um apoio e não garantem a detecção de toda situação de risco.</li>
      </ul>

      <h2>Responsabilidades do assinante</h2>
      <ul>
        <li>Informar a pessoa acompanhada sobre o serviço e obter a concordância dela antes da primeira ligação.</li>
        <li>Manter corretos os dados, os remédios e os contatos cadastrados.</li>
        <li>Guardar a senha da conta em sigilo.</li>
      </ul>

      <h2>Assinatura e cancelamento</h2>
      <p>Os 7 primeiros dias são gratuitos. Depois, a cobrança é mensal pelo Mercado Pago, no plano escolhido. O cancelamento pode ser feito a qualquer momento, sem multa, e vale a partir do ciclo seguinte.</p>

      <h2>Privacidade</h2>
      <p>O tratamento de dados segue a Política de Privacidade e a Lei Geral de Proteção de Dados (Lei 13.709/2018).</p>

      <h2>Foro</h2>
      <p>Fica eleito o foro do domicílio do consumidor.</p>
    </>
  );
}
