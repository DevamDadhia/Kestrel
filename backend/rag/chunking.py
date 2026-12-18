
from langchain_text_splitters import RecursiveCharacterTextSplitter


def split_document(text, metadata):

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=500,
        chunk_overlap=100,
        separators=["\n\n", "\n", ". ", " ", ""]
    )

    chunks = splitter.create_documents(
        texts=[text],
        metadatas=[metadata]
    )

    return chunks
