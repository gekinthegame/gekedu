// Keep failures attached to the test that raised them. Console text is never failure evidence.
export default async function* report(source) {
  for await (const { type, data } of source) {
    if (type === 'test:fail') {
      const error = data.details?.error;
      const cause = error?.cause;
      yield `${JSON.stringify({ type, name: data.name, file: data.file,
        failureType: error?.failureType, code: cause?.code ?? error?.code,
        message: cause?.message ?? error?.message, stack: cause?.stack ?? error?.stack })}\n`;
    } else if (type === 'test:summary' && !data.file) {
      yield `${JSON.stringify({ type, counts: data.counts, success: data.success })}\n`;
    }
  }
}
