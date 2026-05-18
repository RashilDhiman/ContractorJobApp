/**
 * Generates Android mipmaps + iOS AppIcon PNGs from scripts/app-icon.svg
 * (matches LandingScreen: logoTeal #2EC4B6, sparkYellow #F5D547, white briefcase).
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const svgPath = path.join(__dirname, 'app-icon.svg');
const svg = fs.readFileSync(svgPath);

const androidRes = path.join(root, 'android', 'app', 'src', 'main', 'res');
const iosIconset = path.join(
  root,
  'ios',
  'ContractorJobApp',
  'Images.xcassets',
  'AppIcon.appiconset',
);

const androidMipmaps = [
  {folder: 'mipmap-mdpi', size: 48},
  {folder: 'mipmap-hdpi', size: 72},
  {folder: 'mipmap-xhdpi', size: 96},
  {folder: 'mipmap-xxhdpi', size: 144},
  {folder: 'mipmap-xxxhdpi', size: 192},
];

async function writePng(size, outFile) {
  await sharp(svg).resize(size, size).png().toFile(outFile);
}

async function main() {
  for (const {folder, size} of androidMipmaps) {
    const dir = path.join(androidRes, folder);
    fs.mkdirSync(dir, {recursive: true});
    await writePng(size, path.join(dir, 'ic_launcher.png'));
    await writePng(size, path.join(dir, 'ic_launcher_round.png'));
  }

  fs.mkdirSync(iosIconset, {recursive: true});

  const iosSizes = [
    {name: 'AppIcon-20@2x.png', px: 40},
    {name: 'AppIcon-20@3x.png', px: 60},
    {name: 'AppIcon-29@2x.png', px: 58},
    {name: 'AppIcon-29@3x.png', px: 87},
    {name: 'AppIcon-40@2x.png', px: 80},
    {name: 'AppIcon-40@3x.png', px: 120},
    {name: 'AppIcon-60@2x.png', px: 120},
    {name: 'AppIcon-60@3x.png', px: 180},
    {name: 'AppIcon-1024.png', px: 1024},
  ];

  for (const {name, px} of iosSizes) {
    await writePng(px, path.join(iosIconset, name));
  }

  const contents = {
    images: [
      {idiom: 'iphone', scale: '2x', size: '20x20', filename: 'AppIcon-20@2x.png'},
      {idiom: 'iphone', scale: '3x', size: '20x20', filename: 'AppIcon-20@3x.png'},
      {idiom: 'iphone', scale: '2x', size: '29x29', filename: 'AppIcon-29@2x.png'},
      {idiom: 'iphone', scale: '3x', size: '29x29', filename: 'AppIcon-29@3x.png'},
      {idiom: 'iphone', scale: '2x', size: '40x40', filename: 'AppIcon-40@2x.png'},
      {idiom: 'iphone', scale: '3x', size: '40x40', filename: 'AppIcon-40@3x.png'},
      {idiom: 'iphone', scale: '2x', size: '60x60', filename: 'AppIcon-60@2x.png'},
      {idiom: 'iphone', scale: '3x', size: '60x60', filename: 'AppIcon-60@3x.png'},
      {idiom: 'ios-marketing', scale: '1x', size: '1024x1024', filename: 'AppIcon-1024.png'},
    ],
    info: {author: 'xcode', version: 1},
  };

  fs.writeFileSync(path.join(iosIconset, 'Contents.json'), `${JSON.stringify(contents, null, 2)}\n`);

  console.log('App icons generated: Android mipmaps + iOS AppIcon.appiconset');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
