// Home page: the header over the picture, the room without and with power, the curves traced once.
{
const header = document.querySelector('header'), power = document.querySelector('.power'), range = power.querySelector('input');
const over = () => header.classList.toggle('over', scrollY < innerHeight * 0.4);
addEventListener('scroll', over, { passive: true });
over();
range.oninput = () => power.style.setProperty('--at', range.value + '%');
range.oninput();
const seen = new IntersectionObserver((all) => {
  for (const e of all) if (e.isIntersecting) { e.target.classList.add('trace'); seen.unobserve(e.target); }
}, { threshold: 0.3 });
seen.observe(document.querySelector('.chart'));
}
