export const paletas = {
  Veracruz: {
    principal: "#15253e",
    color: "#e7984f",
    claro: "#f6f8fb",
    oscuro: "#0c1524",
  },
  Manglar: {
    principal: "#13483f",
    color: "#82dbb5",
    claro: "#f3f8f5",
    oscuro: "#091c19",
  },
  Terracota: {
    principal: "#572e28",
    color: "#efaa79",
    claro: "#fff7ef",
    oscuro: "#211614",
  },
  Lavanda: {
    principal: "#433469",
    color: "#c6b4ff",
    claro: "#f7f6fc",
    oscuro: "#181627",
  },
};
export const apariencia = {
  ...paletas.Veracruz,
  modo: "sistema",
  fuente: "moderna",
  bordes: "suaves",
};
export const fuentes = {
  moderna: "system-ui,sans-serif",
  clasica: "Georgia,serif",
  limpia: "Arial,sans-serif",
};
export const radios = { rectos: "2px", suaves: "12px", redondos: "24px" };
export const modos = {
  sistema: "Automático",
  claro: "Claro",
  oscuro: "Oscuro",
};
export function luminancia(hex) {
  return hex
    .slice(1)
    .match(/../g)
    .reduce((sum, c, i) => {
      const v = parseInt(c, 16) / 255;
      return (
        sum +
        [0.2126, 0.7152, 0.0722][i] *
          (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
      );
    }, 0);
}
function contraste(hex) {
  const l = luminancia(hex);
  return l > 0.25 ? "#0a1526" : l > 0.179 ? "#000000" : "#ffffff";
}
export function variables(s) {
  return {
    "--principal": s.principal,
    "--sobre-principal": contraste(s.principal),
    "--acento": s.color,
    "--tinta": contraste(s.color),
    "--claro": s.claro,
    "--oscuro": s.oscuro,
    "--titulos": fuentes[s.fuente],
    "--radio": radios[s.bordes],
  };
}
export function aplicar(s) {
  const html = document.documentElement;
  html.dataset.modo = s.modo;
  for (const [k, v] of Object.entries(variables(s)))
    html.style.setProperty(k, v);
}
