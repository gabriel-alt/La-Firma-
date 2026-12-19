// Se inserta en el encabezado antes de cargar Vue. Helmet autoriza solo este texto.
export const inicioTema = `try{const modo=localStorage.getItem("firma-tema");if(["claro","oscuro","sistema"].includes(modo))document.documentElement.dataset.preferencia=modo}catch{}`;
