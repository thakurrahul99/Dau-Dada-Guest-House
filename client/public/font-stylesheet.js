const stylesheet = document.querySelector('link[data-font-stylesheet]');

if (!(stylesheet instanceof HTMLLinkElement)) {
  throw new Error('Font stylesheet link was not found.');
}

const enableStylesheet = () => {
  stylesheet.media = 'all';
};

if (stylesheet.sheet) {
  enableStylesheet();
} else {
  stylesheet.addEventListener('load', enableStylesheet, { once: true });
}
