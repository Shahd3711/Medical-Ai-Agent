import { useState, useRef } from 'react'

export default function ImageUpload({ onImageChange }) {
  const [preview, setPreview] = useState(null)
  const [fileName, setFileName] = useState('')
  const [fileSize, setFileSize] = useState('')
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef()

  function handleFile(file) {
    if (!file) return
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file (JPEG, PNG, WebP).')
      return
    }
    setFileName(file.name)
    setFileSize(`${(file.size / 1024).toFixed(1)} KB`)

    const reader = new FileReader()
    reader.onload = (e) => {
      setPreview(e.target.result)
      onImageChange(file)
    }
    reader.readAsDataURL(file)
  }

  function handleChange(e) { handleFile(e.target.files?.[0]) }

  function handleDrop(e) {
    e.preventDefault()
    setDragging(false)
    handleFile(e.dataTransfer.files?.[0])
  }

  function handleRemove() {
    setPreview(null)
    setFileName('')
    setFileSize('')
    onImageChange(null)
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <div>
      {!preview ? (
        <div
          className={`upload-zone${dragging ? ' dragging' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={handleChange}
            style={{ display: 'none' }}
          />
          <span className="upload-icon">🩻</span>
          <p className="upload-text">
            Drop MRI / scan image here<br />
            <span style={{ opacity: 0.5 }}>JPEG · PNG · WebP · up to 10MB</span>
          </p>
        </div>
      ) : (
        <div className="upload-preview">
          <img src={preview} alt="Preview" className="preview-img" />
          <div className="preview-info">
            <div className="preview-name">{fileName}</div>
            <div className="preview-size">{fileSize}</div>
          </div>
          <button className="btn-remove-img" onClick={handleRemove}>✕ Remove</button>
        </div>
      )}
    </div>
  )
}
