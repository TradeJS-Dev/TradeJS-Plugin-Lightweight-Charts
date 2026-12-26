import { mountReplay } from './index';
const container = document.getElementById('chart')!;
mountReplay(
  container,
  JSON.parse(document.getElementById('report')!.textContent!),
).catch((error: Error) => {
  container.textContent = error.message;
});
