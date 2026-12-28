import PDFKit
import Foundation
let a = CommandLine.arguments
guard let d = PDFDocument(url: URL(fileURLWithPath: a[1])) else { print("cannot open"); exit(1) }
let from = Int(a[2])!, to = Int(a[3])!
for i in (from-1)..<min(to, d.pageCount) { print("=== PDF page \(i+1) of \(d.pageCount) ==="); print(d.page(at: i)?.string ?? "") }
