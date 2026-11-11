import { PLANS } from '../demo-content.constant';
import classes from './pricing-table.module.css';

export function PricingTable() {
  return (
    <section className={classes.section} aria-labelledby="pricing-title">
      <h2 id="pricing-title">Тарифы</h2>
      <table className={classes.table}>
        <caption className={classes.caption}>Сравнение тарифов</caption>
        <thead>
          <tr>
            <th scope="col">Тариф</th>
            <th scope="col">Места</th>
            <th scope="col">Цена в месяц</th>
          </tr>
        </thead>
        <tbody>
          {PLANS.map((plan) => (
            <tr key={plan.id}>
              <th scope="row">{plan.name}</th>
              <td>{plan.seats}</td>
              <td>{plan.price}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
