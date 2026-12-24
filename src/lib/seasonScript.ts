/** December, January and February by the device clock: the winter look turns itself on and off */
export function isWinterNow(date = new Date()): boolean {
  const month = date.getMonth();
  return month === 11 || month < 2;
}

/** isWinterNow() as an inline <head> script, so the summer colours never flash */
export const SEASON_SCRIPT = `(function(){var m=new Date().getMonth();if(m===11||m<2)document.documentElement.dataset.season='winter'})()`;
