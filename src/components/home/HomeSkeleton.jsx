/* Ma'lumot yuklanayotganda bo'sh joy o'rniga yaltiroq kartalar */
export default function HomeSkeleton({ rows = 2 }) {
  return (
    <div className="home-skeleton" aria-busy="true" aria-label="Yuklanmoqda">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="home-skeleton__row">
          <span className="sk sk--title" />
          <span className="sk sk--sub" />
          <div className="home-skeleton__cards">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="home-skeleton__card">
                <span className="sk sk--img" />
                <span className="sk sk--line" />
                <span className="sk sk--line sk--short" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
