import { formulaOf } from '../../lib/valueFormula.js';
import FormulaDiagram, { diagramParts } from './FormulaDiagram.jsx';
import { moneyText, partOf } from '../../lib/valueWizard.js';

// REQ-475/476 (full precision here, so a small input change moves the line; the amount box, row and drawer round to 3 digits, REQ-544): how the amount is made, as one line from the driver's own inputs. After "=" the server's amount; an error or no answer yet shows "Not set", never an old amount.
export default function FormulaLine({ driver, answers, yearly, status }) {
  const part = partOf(yearly, driver.id);
  const { text, longer } = formulaOf(driver, answers.drivers[driver.id]?.inputs, part, answers.currency || yearly?.currency);
  if (!text) return null;
  const amount = status === 'error' || !part ? 'Not set' : moneyText(yearly?.total?.unit, part.amount, undefined, true);
  const currency = answers.currency || yearly?.currency;
  const sentence = `${text} = ${amount}${amount === 'Not set' ? '' : ' a year'}`;
  const diagram = amount !== 'Not set' && diagramParts(driver, answers.drivers[driver.id]?.inputs, part, currency);
  if (diagram) return <FormulaDiagram {...diagram} amount={amount} label={sentence} />;
  return (
    <p data-formula-line="" title={text} className="line-clamp-1 rounded-md border border-border bg-bg-subtle px-3 py-1 text-sm tabular-nums text-text-primary">
      {longer ? <span className="text-warning-fg">{text}</span> : sentence}
    </p>
  );
}
