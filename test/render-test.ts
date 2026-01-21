// Programmatic render test using @remotion/renderer
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import path from 'path';
import fs from 'fs';

const sampleProps = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'sample-props.json'), 'utf-8')
);

async function renderTest() {
  console.log('Bundling...');
  const bundled = await bundle({
    entryPoint: path.join(__dirname, '../src/index.ts'),
    webpackOverride: (config) => config,
  });

  // Test 16:9
  console.log('Selecting 16:9 composition...');
  const composition16x9 = await selectComposition({
    serveUrl: bundled,
    id: 'educational-16x9-v1-0-0',
    inputProps: sampleProps,
  });

  console.log('Rendering 16:9...');
  await renderMedia({
    composition: composition16x9,
    serveUrl: bundled,
    codec: 'h264',
    outputLocation: path.join(__dirname, '../out/test-16x9.mp4'),
    inputProps: sampleProps,
  });
  console.log('16:9 render complete: out/test-16x9.mp4');

  // Test 9:16
  const props9x16 = {...sampleProps, templateId: 'educational-9x16'};
  console.log('Selecting 9:16 composition...');
  const composition9x16 = await selectComposition({
    serveUrl: bundled,
    id: 'educational-9x16-v1-0-0',
    inputProps: props9x16,
  });

  console.log('Rendering 9:16...');
  await renderMedia({
    composition: composition9x16,
    serveUrl: bundled,
    codec: 'h264',
    outputLocation: path.join(__dirname, '../out/test-9x16.mp4'),
    inputProps: props9x16,
  });
  console.log('9:16 render complete: out/test-9x16.mp4');

  console.log('All renders complete!');
}

renderTest().catch(console.error);
