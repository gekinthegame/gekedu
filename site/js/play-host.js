const params = new URLSearchParams(location.search);
if (params.get('role') === 'student') {
  const { startStudentHost } = await import('./play-student.js');
  startStudentHost(params);
} else {
  await import('./play-preview.js');
}
