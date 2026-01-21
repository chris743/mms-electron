import React, { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Box,
  Typography,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Collapse,
  IconButton,
  TextField,
  Menu,
  MenuItem,
  Divider,
  InputAdornment,
} from '@mui/material';
import {
  Folder,
  FolderOpen,
  Description,
  ExpandLess,
  ExpandMore,
  MoreVert,
  DriveFileMove,
  Delete,
  Search,
  Star,
} from '@mui/icons-material';

function TemplateBrowser({
  open,
  onClose,
  templates,
  folders,
  onSelect,
  onMoveToFolder,
  onDeleteTemplate,
}) {
  const [expandedFolders, setExpandedFolders] = useState({ '': true });
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [newFolderName, setNewFolderName] = useState('');
  const [moveMenuAnchor, setMoveMenuAnchor] = useState(null);
  const [templateToMove, setTemplateToMove] = useState(null);
  const [contextMenuAnchor, setContextMenuAnchor] = useState(null);
  const [contextTemplate, setContextTemplate] = useState(null);

  // Group templates by folder
  const getGroupedTemplates = () => {
    const grouped = { '': [] };

    // Initialize all folders
    folders.forEach((f) => {
      grouped[f] = [];
    });

    // Group templates
    templates.forEach((t) => {
      const folder = t.folder || '';
      if (!grouped[folder]) {
        grouped[folder] = [];
      }
      grouped[folder].push(t);
    });

    return grouped;
  };

  const groupedTemplates = getGroupedTemplates();

  // Filter templates by search
  const filteredTemplates = searchQuery
    ? templates.filter(
        (t) =>
          t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (t.description && t.description.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : null;

  const toggleFolder = (folder) => {
    setExpandedFolders((prev) => ({
      ...prev,
      [folder]: !prev[folder],
    }));
  };

  const handleTemplateClick = (template) => {
    setSelectedTemplate(template);
  };

  const handleTemplateDoubleClick = (template) => {
    onSelect(template);
    onClose();
  };

  const handleLoadSelected = () => {
    if (selectedTemplate) {
      onSelect(selectedTemplate);
      onClose();
    }
  };

  const handleContextMenu = (event, template) => {
    event.preventDefault();
    event.stopPropagation();
    setContextTemplate(template);
    setContextMenuAnchor(event.currentTarget);
  };

  const handleMoveClick = (template) => {
    setTemplateToMove(template);
    setMoveMenuAnchor(contextMenuAnchor);
    setContextMenuAnchor(null);
  };

  const handleMoveToFolder = async (folder) => {
    if (templateToMove && onMoveToFolder) {
      await onMoveToFolder(templateToMove.id, folder);
    }
    setMoveMenuAnchor(null);
    setTemplateToMove(null);
  };

  const handleDeleteClick = async () => {
    if (contextTemplate && onDeleteTemplate) {
      if (window.confirm(`Delete template "${contextTemplate.name}"? This cannot be undone.`)) {
        await onDeleteTemplate(contextTemplate.id);
      }
    }
    setContextMenuAnchor(null);
    setContextTemplate(null);
  };

  const renderTemplate = (template) => (
    <ListItem
      key={template.id}
      disablePadding
      secondaryAction={
        <IconButton
          edge="end"
          size="small"
          onClick={(e) => handleContextMenu(e, template)}
        >
          <MoreVert fontSize="small" />
        </IconButton>
      }
    >
      <ListItemButton
        selected={selectedTemplate?.id === template.id}
        onClick={() => handleTemplateClick(template)}
        onDoubleClick={() => handleTemplateDoubleClick(template)}
        sx={{ pl: 4 }}
      >
        <ListItemIcon sx={{ minWidth: 36 }}>
          <Description fontSize="small" />
        </ListItemIcon>
        <ListItemText
          primary={
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {template.name}
              {template.is_default && (
                <Star fontSize="small" sx={{ color: 'warning.main' }} />
              )}
            </Box>
          }
          secondary={template.description}
          primaryTypographyProps={{ variant: 'body2' }}
          secondaryTypographyProps={{ variant: 'caption', noWrap: true }}
        />
      </ListItemButton>
    </ListItem>
  );

  const renderFolderSection = (folderName, folderTemplates) => {
    const isRoot = folderName === '';
    const displayName = isRoot ? 'Uncategorized' : folderName;
    const isExpanded = expandedFolders[folderName] ?? false;

    return (
      <Box key={folderName}>
        <ListItemButton onClick={() => toggleFolder(folderName)}>
          <ListItemIcon sx={{ minWidth: 36 }}>
            {isExpanded ? (
              <FolderOpen color={isRoot ? 'action' : 'primary'} />
            ) : (
              <Folder color={isRoot ? 'action' : 'primary'} />
            )}
          </ListItemIcon>
          <ListItemText
            primary={displayName}
            secondary={`${folderTemplates.length} template${folderTemplates.length !== 1 ? 's' : ''}`}
            primaryTypographyProps={{ fontWeight: 500 }}
          />
          {isExpanded ? <ExpandLess /> : <ExpandMore />}
        </ListItemButton>
        <Collapse in={isExpanded} timeout="auto">
          <List disablePadding>
            {folderTemplates.length === 0 ? (
              <ListItem sx={{ pl: 4 }}>
                <ListItemText
                  secondary="No templates"
                  secondaryTypographyProps={{ variant: 'caption', fontStyle: 'italic' }}
                />
              </ListItem>
            ) : (
              folderTemplates.map(renderTemplate)
            )}
          </List>
        </Collapse>
      </Box>
    );
  };

  // Sort folders alphabetically, but keep root ('') first
  const sortedFolders = ['', ...folders.filter((f) => f !== '').sort()];

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
        <DialogTitle>Templates</DialogTitle>
        <DialogContent dividers sx={{ p: 0 }}>
          {/* Search */}
          <Box sx={{ p: 2, pb: 1 }}>
            <TextField
              size="small"
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              fullWidth
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Search fontSize="small" />
                  </InputAdornment>
                ),
              }}
            />
          </Box>

          {/* Template List */}
          <List sx={{ pt: 0 }}>
            {filteredTemplates ? (
              // Search results
              filteredTemplates.length === 0 ? (
                <ListItem>
                  <ListItemText
                    secondary="No templates found"
                    secondaryTypographyProps={{ textAlign: 'center' }}
                  />
                </ListItem>
              ) : (
                filteredTemplates.map(renderTemplate)
              )
            ) : (
              // Folder view
              sortedFolders.map((folder) =>
                renderFolderSection(folder, groupedTemplates[folder] || [])
              )
            )}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleLoadSelected}
            disabled={!selectedTemplate}
          >
            Load Template
          </Button>
        </DialogActions>
      </Dialog>

      {/* Context Menu */}
      <Menu
        anchorEl={contextMenuAnchor}
        open={Boolean(contextMenuAnchor)}
        onClose={() => setContextMenuAnchor(null)}
      >
        <MenuItem onClick={() => handleMoveClick(contextTemplate)}>
          <ListItemIcon>
            <DriveFileMove fontSize="small" />
          </ListItemIcon>
          Move to Folder
        </MenuItem>
        <Divider />
        <MenuItem onClick={handleDeleteClick} sx={{ color: 'error.main' }}>
          <ListItemIcon>
            <Delete fontSize="small" color="error" />
          </ListItemIcon>
          Delete
        </MenuItem>
      </Menu>

      {/* Move to Folder Dialog */}
      <Dialog
        open={Boolean(moveMenuAnchor)}
        onClose={() => {
          setMoveMenuAnchor(null);
          setTemplateToMove(null);
          setNewFolderName('');
        }}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Move to Folder</DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Select an existing folder or type a new folder name:
          </Typography>
          <TextField
            autoFocus
            label="Folder Name"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            fullWidth
            placeholder="Type new folder name or select below"
            size="small"
            sx={{ mb: 2 }}
          />
          <List dense sx={{ maxHeight: 200, overflow: 'auto', border: 1, borderColor: 'divider', borderRadius: 1 }}>
            <ListItemButton
              selected={newFolderName === ''}
              onClick={() => setNewFolderName('')}
            >
              <ListItemIcon sx={{ minWidth: 36 }}>
                <Folder fontSize="small" />
              </ListItemIcon>
              <ListItemText primary="Uncategorized" />
            </ListItemButton>
            {folders.map((folder) => (
              <ListItemButton
                key={folder}
                selected={newFolderName === folder}
                onClick={() => setNewFolderName(folder)}
              >
                <ListItemIcon sx={{ minWidth: 36 }}>
                  <Folder fontSize="small" color="primary" />
                </ListItemIcon>
                <ListItemText primary={folder} />
              </ListItemButton>
            ))}
          </List>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => {
            setMoveMenuAnchor(null);
            setTemplateToMove(null);
            setNewFolderName('');
          }}>
            Cancel
          </Button>
          <Button
            variant="contained"
            onClick={() => {
              handleMoveToFolder(newFolderName);
              setNewFolderName('');
            }}
          >
            Move
          </Button>
        </DialogActions>
      </Dialog>

    </>
  );
}

export default TemplateBrowser;
