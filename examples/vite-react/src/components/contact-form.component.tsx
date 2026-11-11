import classes from './contact-form.module.css';

export function ContactForm() {
  return (
    <section className={classes.section} aria-labelledby="contact-title">
      <h2 id="contact-title">Напишите нам</h2>
      <form className={classes.form} onSubmit={(event) => event.preventDefault()}>
        <fieldset className={classes.fieldset}>
          <legend>Ваши данные</legend>
          <label className={classes.field}>
            <span>Имя</span>
            <input className={classes.input} type="text" name="name" autoComplete="name" />
          </label>
          <label className={classes.field}>
            <span>Почта</span>
            <input className={classes.input} type="email" name="email" autoComplete="email" />
          </label>
          <label className={classes.field}>
            <span>Сообщение</span>
            <textarea className={classes.input} name="message" rows={4} />
          </label>
        </fieldset>
        <button className={classes.submit} type="submit">
          Отправить
        </button>
      </form>
    </section>
  );
}
