import React, { useState, useRef } from 'react';
import { Box, Paper } from '@mui/material';

// Measure text width using canvas API
function measureTextWidth(text, fontSize, fontFamily = 'Arial', bold = false) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx.font = `${bold ? 'bold ' : ''}${fontSize}px ${fontFamily}`;
  return ctx.measureText(text).width;
}

// Substitute product variables in text
// Supports: {{product.description}}, {{product.gtin}}, {{product.company_prefix}}, etc.
function substituteVariables(text, product) {
  if (!text || !product) return text;

  return text.replace(/\{\{product\.(\w+)\}\}/g, (match, field) => {
    const value = product[field];
    return value !== undefined && value !== null ? String(value) : match;
  });
}

function Canvas({
  elements,
  selectedId,
  setSelectedId,
  updateElement,
  labelWidth,
  labelHeight,
  zoom,
  showGrid,
  gridSize,
  onDoubleClick,
  previewProduct,
}) {
  const canvasRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const lastClickTime = useRef(0);
  const lastClickId = useRef(null);

  const handleMouseDown = (e, id) => {
    const el = elements.find((e) => e.id === id);
    if (el?.locked) return;

    e.stopPropagation();

    // Double-click detection
    const now = Date.now();
    if (lastClickId.current === id && now - lastClickTime.current < 300) {
      // Double-click detected
      if (onDoubleClick) {
        onDoubleClick(id, e);
      }
      lastClickTime.current = 0;
      lastClickId.current = null;
      return;
    }
    lastClickTime.current = now;
    lastClickId.current = id;

    const rect = canvasRef.current.getBoundingClientRect();
    setSelectedId(id);
    setIsDragging(true);
    setDragOffset({
      x: (e.clientX - rect.left) / zoom - el.x,
      y: (e.clientY - rect.top) / zoom - el.y,
    });
  };

  const handleMouseMove = (e) => {
    if (!isDragging || !selectedId) return;
    const el = elements.find((e) => e.id === selectedId);
    if (el?.locked) return;

    const rect = canvasRef.current.getBoundingClientRect();
    let newX = (e.clientX - rect.left) / zoom - dragOffset.x;
    let newY = (e.clientY - rect.top) / zoom - dragOffset.y;

    if (showGrid) {
      newX = Math.round(newX / gridSize) * gridSize;
      newY = Math.round(newY / gridSize) * gridSize;
    }

    updateElement(selectedId, {
      x: Math.max(0, Math.min(newX, labelWidth - 10)),
      y: Math.max(0, Math.min(newY, labelHeight - 10)),
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const handleCanvasClick = (e) => {
    if (e.target === canvasRef.current) {
      setSelectedId(null);
    }
  };

  const renderElement = (el) => {
    if (!el.visible) return null;

    const isSelected = el.id === selectedId;

    const baseStyle = {
      position: 'absolute',
      left: el.x * zoom,
      top: el.y * zoom,
      cursor: el.locked ? 'not-allowed' : 'move',
      outline: isSelected ? '2px solid #3b82f6' : 'none',
      outlineOffset: '2px',
      opacity: el.locked ? 0.7 : 1,
    };

    switch (el.type) {
      case 'text': {
        // Substitute product variables for preview
        const displayText = substituteVariables(el.text || '', previewProduct);

        // Calculate actual text dimensions
        const textWidth = measureTextWidth(displayText, el.fontSize || 24, el.fontFamily || 'Arial', el.bold);
        const textHeight = (el.fontSize || 24) * 1.2;

        // Use element width if set, otherwise use actual text width
        const displayWidth = el.width ? Math.min(el.width, textWidth) : textWidth;
        const displayHeight = textHeight;

        return (
          <div
            key={el.id}
            style={{
              ...baseStyle,
              width: displayWidth * zoom,
              height: displayHeight * zoom,
              fontSize: el.fontSize * zoom,
              fontFamily: el.fontFamily || 'Arial',
              fontWeight: el.bold ? 'bold' : 'normal',
              textAlign: el.align || 'left',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              color: '#000',
              lineHeight: 1.2,
            }}
            onMouseDown={(e) => handleMouseDown(e, el.id)}
          >
            {displayText}
          </div>
        );
      }

      case 'barcode-gs1-128':
      case 'barcode-upc':
      case 'barcode-ean': {
        // Substitute product variables in barcode data for display
        const rawData = substituteVariables(el.data || '', previewProduct);
        // Use element's width/height as bounding box, show placeholder pattern
        const barcodeWidth = el.width || 300;
        const barcodeHeight = el.height || 80;
        const textHeight = el.showText ? 16 : 0;
        const barHeight = barcodeHeight - textHeight;

        return (
          <div
            key={el.id}
            style={{
              ...baseStyle,
              width: barcodeWidth * zoom,
              height: barcodeHeight * zoom,
              background: '#fff',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
            onMouseDown={(e) => handleMouseDown(e, el.id)}
          >
            {/* Placeholder barcode bars */}
            <div
              style={{
                width: '100%',
                height: barHeight * zoom,
                background: 'repeating-linear-gradient(90deg, #000 0px, #000 2px, #fff 2px, #fff 3px, #000 3px, #000 4px, #fff 4px, #fff 7px)',
              }}
            />
            {/* Human readable text */}
            {el.showText && (
              <div
                style={{
                  width: '100%',
                  height: textHeight * zoom,
                  textAlign: 'center',
                  fontSize: 11 * zoom,
                  fontFamily: 'Arial, sans-serif',
                  color: '#000',
                  overflow: 'hidden',
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis',
                }}
              >
                {rawData}
              </div>
            )}
          </div>
        );
      }

      case 'barcode-gs1-databar': {
        const databarData = substituteVariables(el.data || '', previewProduct);
        return (
          <div
            key={el.id}
            style={{
              ...baseStyle,
              width: el.width * zoom,
              height: el.height * zoom,
              border: '1px solid #000',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              background: '#fff',
              fontSize: 10 * zoom,
              fontFamily: 'Arial, sans-serif',
            }}
            onMouseDown={(e) => handleMouseDown(e, el.id)}
          >
            <div style={{ fontFamily: 'Arial, sans-serif', marginBottom: 2, color: '#000' }}>
              GS1 DataBar
            </div>
            <div
              style={{
                width: '90%',
                height: '60%',
                background:
                  'repeating-linear-gradient(90deg, #000 0px, #000 2px, #fff 2px, #fff 4px)',
              }}
            />
            {el.showText && (
              <div style={{ fontSize: 8 * zoom, marginTop: 2, color: '#000', fontFamily: 'Arial, sans-serif' }}>
                {databarData}
              </div>
            )}
          </div>
        );
      }

      case 'voicepick': {
        const voiceText = substituteVariables(el.text || '', previewProduct);
        // Box size: use element dimensions, crop to fit if smaller than text
        const boxWidth = (el.width || 100) + 20; // Add padding for border box
        const boxHeight = (el.height || 50) + 10;

        return (
          <div
            key={el.id}
            style={{
              ...baseStyle,
              width: boxWidth * zoom,
              height: boxHeight * zoom,
              border: '2px solid #000',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: el.fontFamily || 'Arial',
              fontSize: el.fontSize * zoom,
              fontWeight: 'bold',
              background: '#fff',
              color: '#000',
              overflow: 'hidden',
            }}
            onMouseDown={(e) => handleMouseDown(e, el.id)}
          >
            {voiceText}
          </div>
        );
      }

      case 'datebox': {
        const dateText = substituteVariables(el.text || '', previewProduct);
        return (
          <div
            key={el.id}
            style={{
              ...baseStyle,
              width: el.width * zoom,
              height: el.height * zoom,
              border: '2px solid #000',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: el.fontSize * zoom,
              fontWeight: 'bold',
              fontFamily: 'Arial, sans-serif',
              background: '#fff',
              color: '#000',
              overflow: 'hidden',
            }}
            onMouseDown={(e) => handleMouseDown(e, el.id)}
          >
            {dateText}
          </div>
        );
      }

      case 'box':
        return (
          <div
            key={el.id}
            style={{
              ...baseStyle,
              width: el.width * zoom,
              height: el.height * zoom,
              border: `${el.borderWidth}px solid #000`,
              background: 'transparent',
            }}
            onMouseDown={(e) => handleMouseDown(e, el.id)}
          />
        );

      case 'line':
        return (
          <div
            key={el.id}
            style={{
              ...baseStyle,
              width: el.width * zoom,
              height: Math.max(el.height * zoom, 1),
              background: '#000',
            }}
            onMouseDown={(e) => handleMouseDown(e, el.id)}
          />
        );

      case 'image':
        return (
          <div
            key={el.id}
            style={{
              ...baseStyle,
              width: el.width * zoom,
              height: el.height * zoom,
              overflow: 'hidden',
            }}
            onMouseDown={(e) => handleMouseDown(e, el.id)}
          >
            {el.imageData ? (
              <img
                src={el.imageData}
                alt="Label image"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'fill',
                  pointerEvents: 'none',
                }}
                draggable={false}
              />
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  border: '2px dashed #999',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#999',
                  fontSize: 12 * zoom,
                }}
              >
                No Image
              </div>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <Box
      sx={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'auto',
        bgcolor: 'background.default',
        p: 4,
      }}
    >
      <Paper
        ref={canvasRef}
        elevation={4}
        sx={{
          width: labelWidth * zoom,
          height: labelHeight * zoom,
          position: 'relative',
          bgcolor: '#fff',
          backgroundImage: showGrid
            ? `linear-gradient(#ddd 1px, transparent 1px), linear-gradient(90deg, #ddd 1px, transparent 1px)`
            : 'none',
          backgroundSize: `${gridSize * zoom}px ${gridSize * zoom}px`,
          cursor: 'default',
          flexShrink: 0,
        }}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onClick={handleCanvasClick}
      >
        {elements.map(renderElement)}
      </Paper>
    </Box>
  );
}

export default Canvas;
