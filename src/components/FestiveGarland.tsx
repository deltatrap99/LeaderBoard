const COLORS = ['#ef4444', '#facc15', '#22c55e', '#60a5fa', '#f472b6'];

/** Dây đèn nhấp nháy bám dưới header. Chỉ trang trí nên ẩn khỏi trình đọc màn hình. */
export function FestiveGarland() {
  const bulbs = Array.from({ length: 40 });
  return (
    <div aria-hidden="true" className="festive-garland absolute left-0 right-0 top-full h-7 pointer-events-none overflow-hidden">
      <svg viewBox="0 0 1000 28" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
        <path d="M0,2 Q12.5,14 25,2 T50,2 T75,2 T100,2 T125,2 T150,2 T175,2 T200,2 T225,2 T250,2 T275,2 T300,2 T325,2 T350,2 T375,2 T400,2 T425,2 T450,2 T475,2 T500,2 T525,2 T550,2 T575,2 T600,2 T625,2 T650,2 T675,2 T700,2 T725,2 T750,2 T775,2 T800,2 T825,2 T850,2 T875,2 T900,2 T925,2 T950,2 T975,2 T1000,2"
          fill="none" stroke="#14532d" strokeWidth="1.6" />
      </svg>
      <div className="absolute inset-0 flex justify-between px-1">
        {bulbs.map((_, i) => (
          <span
            key={i}
            className="festive-bulb block w-1.5 sm:w-2 h-2.5 sm:h-3 rounded-full"
            style={{
              marginTop: i % 2 === 0 ? 9 : 2,
              background: COLORS[i % COLORS.length],
              color: COLORS[i % COLORS.length],
              animationDelay: `${(i % 5) * 0.35}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
