// drop-bloom 12-17: gzips a painting's parts off the main thread (92 MB took the page 1.4 s of frozen frames).
self.onmessage = async e => {
  try { self.postMessage({ blob: await new Response(new Blob(e.data).stream().pipeThrough(new CompressionStream('gzip'))).blob() }); }
  catch (err) { self.postMessage({ error: String(err) }); }
};
