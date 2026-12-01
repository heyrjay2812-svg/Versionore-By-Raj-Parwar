import JSZip from 'jszip';

export interface AndroidSourceFile {
  path: string;
  content: string;
  category: 'Gradle & Manifest' | 'Core & Data' | 'Playback & Metadata' | 'Motion AI' | 'Compose UI' | 'Docs & Resources';
}

const rawAndroidFiles = import.meta.glob('/android/**/*', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function classifyPath(path: string): AndroidSourceFile['category'] {
  if (path.endsWith('.gradle.kts') || path.endsWith('.properties') || path.endsWith('.pro') || path.endsWith('AndroidManifest.xml')) {
    return 'Gradle & Manifest';
  }
  if (path.includes('/data/') || path.endsWith('VersionoreApplication.kt')) {
    return 'Core & Data';
  }
  if (path.includes('/playback/') || path.includes('/metadata/') || path.includes('/audio/') || path.includes('/video/')) {
    return 'Playback & Metadata';
  }
  if (path.includes('/motion/')) {
    return 'Motion AI';
  }
  if (path.includes('/ui/') || path.endsWith('MainActivity.kt')) {
    return 'Compose UI';
  }
  return 'Docs & Resources';
}

export function getAndroidProjectFiles(): AndroidSourceFile[] {
  return Object.entries(rawAndroidFiles)
    .map(([fullPath, content]) => {
      const cleanPath = fullPath.replace(/^\/android\//, '');
      return {
        path: cleanPath,
        content,
        category: classifyPath(cleanPath),
      };
    })
    .sort((a, b) => a.path.localeCompare(b.path));
}

export async function downloadAndroidProjectZip(): Promise<void> {
  const files = getAndroidProjectFiles();
  const zip = new JSZip();
  for (const file of files) {
    zip.file(`VERSIONORE-Android/${file.path}`, file.content);
  }
  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'VERSIONORE-Android-Studio-Project.zip';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
