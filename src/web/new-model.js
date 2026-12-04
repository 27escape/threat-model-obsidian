// What a new model starts with in the web app (app-models.js create): one person using one computer, so the views
// show something straight away, then the main parts of the language as comments, to uncomment and change.

/** The text of a new model called `name`. */
function twNewModel(name) {
  const title = String(name).replace(/"/g, '”');
  return `title = "${title}"

// A person using a computer: change these, or add your own.
person user "User" { icon = "user" }
container computer "Computer" { icon = "laptop" }

user -> computer "Uses"

// To try more, remove the // from the start of these lines (Help has the whole language):
//
// zone internet "Internet" { trust = "untrusted" }
// zone office "Office network" { trust = "trusted" }
//
// store files "File server" { technology = "SMB share"  zone = office }
//
// computer -> files "Saves documents" {
//   protocol = "SMB"
//   data = ["Customer letters #pii"]
//   threat T01 "Someone on the network reads the documents" #I #medium {
//     mitigation = "Encrypt the share (SMB 3)"
//   }
// }
//
// scenario save "Saving a letter" {
//   user -> computer
//   computer -> files
// }
`;
}
