export const stepClass = (i, index) => (i === index ? 'bg-db-red-50 text-db-red-fg font-semibold' : i < index ? 'text-text-primary' : 'text-text-tertiary');

export default function WizardStepper({ items, index, vertical = false, className = '', ...rest }) {
  return (
    <ol aria-label="Steps" data-wizard-stepper="" data-wizard-stepper-layout={vertical ? 'vertical' : 'horizontal'} {...rest}
      className={`flex gap-x-1 gap-y-1 ${vertical ? '' : 'text-xs'} ${vertical ? 'flex-wrap text-sm md:flex-col md:flex-nowrap md:gap-y-1.5' : 'flex-wrap items-center'} ${className}`}>
      {items.map((item, i) => (
        <li key={item.key} aria-current={i === index ? 'step' : undefined} {...item.attrs}
          className={`shrink-0 whitespace-nowrap rounded-full ${stepClass(i, index)}`}>
          {item.content}
        </li>
      ))}
    </ol>
  );
}
