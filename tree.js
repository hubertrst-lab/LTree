// 主函数：初始化页面和事件监听
window.addEventListener('DOMContentLoaded', function() {
    const treeCodeInput = document.getElementById('treeCode');
    const previewBtn = document.getElementById('previewBtn');
    const errorMsg = document.getElementById('errorMsg');
    const canvas = document.getElementById('treeCanvas');
    const ctx = canvas.getContext('2d');
    
    // 设置画布初始尺寸
    canvas.width = 1000;
    canvas.height = 600;
    
    // 预览按钮点击事件
    previewBtn.addEventListener('click', function() {
        previewTree();
    });
    
    // 添加点击事件，点击输入框后自动清除默认内容
    let isDefaultContent = true;
    treeCodeInput.addEventListener('click', function() {
        if (isDefaultContent) {
            this.value = '';
            this.classList.remove('placeholder-text');
            isDefaultContent = false;
        }
    });
    
    // 添加输入事件，用户输入后标记为非默认内容
    treeCodeInput.addEventListener('input', function() {
        if (this.value.trim() !== '') {
            isDefaultContent = false;
            this.classList.remove('placeholder-text');
        }
    });
    
    // 预览关系图的函数
    function previewTree() {
        const code = treeCodeInput.value.trim();
        
        try {
            // 隐藏错误消息
            errorMsg.style.display = 'none';
            
            // 解析代码并获取森林
            const forest = parseCode(code);
            
            // 检查是否存在环
            const hasCycle = checkForCycles(forest);
            if (hasCycle) {
                throw new Error('检测到环，输入的不是有效的关系结构！');
            }
            
            // 计算节点位置
            calculatePositions(forest);
            
            // 绘制森林
            drawForest(ctx, canvas, forest);
        } catch (error) {
            // 显示错误消息
            errorMsg.textContent = error.message;
            errorMsg.style.display = 'block';
        }
    }
    
    // 页面加载时，如果有默认代码，自动预览
    if (treeCodeInput.value.trim()) {
        setTimeout(previewTree, 100);
    }
});

// 解析用户输入的代码，返回森林（多棵树的集合）
function parseCode(code) {
    console.log('解析输入代码:', code);
    if (!code) {
        return [];
    }
    
    const lines = code.split('\n');
    const forest = new Map(); // 键是根节点ID，值是根节点对象
    const allNodes = new Map(); // 存储所有节点
    
    // 解析每一行代码
    for (let line of lines) {
        line = line.trim();
        if (!line) continue;
        
        // 处理级联情况，如 A->B=>C
        // 首先，将整行按箭头符号分割成多个部分
        const parts = [];
        let currentPos = 0;
        
        // 找到所有箭头位置
        while (currentPos < line.length) {
            const leftArrowIndex = line.indexOf('=>', currentPos);
            const rightArrowIndex = line.indexOf('->', currentPos);
            
            // 找到下一个箭头的位置
            let nextArrowIndex = -1;
            let arrowType = null;
            
            if (leftArrowIndex === -1 && rightArrowIndex === -1) {
                break; // 没有更多箭头
            } else if (leftArrowIndex === -1) {
                nextArrowIndex = rightArrowIndex;
                arrowType = '->';
            } else if (rightArrowIndex === -1) {
                nextArrowIndex = leftArrowIndex;
                arrowType = '=>';
            } else {
                nextArrowIndex = Math.min(leftArrowIndex, rightArrowIndex);
                arrowType = (nextArrowIndex === leftArrowIndex) ? '=>' : '->';
            }
            
            // 提取箭头前的节点ID
            const nodeId = line.substring(currentPos, nextArrowIndex).trim();
            if (nodeId) {
                parts.push(nodeId);
            }
            
            // 记录箭头类型
            parts.push(arrowType);
            
            // 移动到箭头之后
            currentPos = nextArrowIndex + 2;
        }
        
        // 提取最后一个节点ID（如果有）
        const lastNodeId = line.substring(currentPos).trim();
        if (lastNodeId) {
            parts.push(lastNodeId);
        }
        
        // 现在我们有了类似 ["A", "->", "B", "=>", "C"] 的数组
        // 处理这个数组来构建树结构
        if (parts.length >= 3) {
            let currentNodeId = parts[0];
            
                // 确保根节点存在
            if (!allNodes.has(currentNodeId)) {
                const rootNode = { id: currentNodeId, left: null, right: null, parent: null, x: 0, y: 0, width: 0, height: 30 };
                allNodes.set(currentNodeId, rootNode);
                forest.set(currentNodeId, rootNode);
            }
            
            // 处理关系对
            for (let i = 1; i < parts.length - 1; i += 2) {
                const arrowType = parts[i];
                const nextNodeId = parts[i + 1];
                
                // 获取或创建当前节点
                const currentNode = allNodes.get(currentNodeId);
                
                // 获取或创建下一个节点
                let nextNode = allNodes.get(nextNodeId);
                if (!nextNode) {
                    nextNode = { id: nextNodeId, left: null, right: null, parent: null, x: 0, y: 0, width: 0, height: 30 };
                    allNodes.set(nextNodeId, nextNode);
                } else if (nextNode.parent !== null && nextNode.parent.id !== currentNodeId) {
                    // 检查是否尝试将一个节点设置为多个父节点的子节点
                    throw new Error(`节点 ${nextNodeId} 不能有多个父节点！`);
                }
                
                // 设置父子关系
                if (arrowType === '=>') {
                    currentNode.left = nextNode;
                    console.log(`设置 ${currentNodeId} 的左子节点为 ${nextNodeId}`);
                } else {
                    currentNode.right = nextNode;
                    console.log(`设置 ${currentNodeId} 的右子节点为 ${nextNodeId}`);
                }
                
                // 如果子节点之前被认为是根节点，现在移除
                if (forest.has(nextNodeId)) {
                    forest.delete(nextNodeId);
                }
                
                // 更新子节点的父节点引用
                nextNode.parent = currentNode;
                
                // 移动到下一个节点
                currentNodeId = nextNodeId;
            }
        }
    }
    
    // 返回森林中的所有树（根节点数组）
    return Array.from(forest.values());
}

// 检查森林中是否存在环
function checkForCycles(forest) {
    const visited = new Set();
    const recursionStack = new Set();
    
    // 对每棵树进行DFS检查
    for (let root of forest) {
        if (hasCycleDFS(root, visited, recursionStack)) {
            return true;
        }
    }
    
    return false;
}

// DFS检查是否存在环
function hasCycleDFS(node, visited, recursionStack) {
    if (recursionStack.has(node.id)) {
        return true; // 检测到环
    }
    
    if (visited.has(node.id)) {
        return false; // 已经检查过，无环
    }
    
    // 标记为已访问和在递归栈中
    visited.add(node.id);
    recursionStack.add(node.id);
    
    // 检查左子树和右子树
    if (node.left && hasCycleDFS(node.left, visited, recursionStack)) {
        return true;
    }
    
    if (node.right && hasCycleDFS(node.right, visited, recursionStack)) {
        return true;
    }
    
    // 从递归栈中移除
    recursionStack.delete(node.id);
    return false;
}

// 计算森林中所有节点的位置
function calculatePositions(forest) {
    console.log('计算位置前的森林结构:', forest);
    const HORIZONTAL_GAP = 90;  // 进一步减小水平间距，使布局更加紧凑
    const VERTICAL_GAP = 80;    // 保持垂直间距
    const TREE_GAP = 150;       // 保持树之间的间距
    
    let currentX = HORIZONTAL_GAP;
    const startY = VERTICAL_GAP;
    
    // 为每棵树计算位置
    for (let root of forest) {
        // 设置根节点的初始位置
        root.x = 0; // 临时值，后续会调整
        root.y = startY;
        
        // 计算水平位置（确保右子节点在父节点正右方）
        calculateHorizontalPositions(root, 0, HORIZONTAL_GAP);
        console.log('计算水平位置后的根节点:', root);
        
        // 找出这棵树的最左和最右坐标，用于调整多棵树之间的间距
        const treeBounds = getTreeBounds(root);
        
        // 调整整棵树的水平位置
        adjustTreePosition(root, currentX - treeBounds.minX);
        
        // 更新下一棵树的起始位置
        currentX = currentX + (treeBounds.maxX - treeBounds.minX) + TREE_GAP;
    }
}

// 计算节点的水平位置
function calculateHorizontalPositions(node, level, gap) {
    if (!node) return;
    
    // 先处理左子节点，确保垂直关系正确
    if (node.left) {
        node.left.x = node.x;          // 水平位置与父节点相同
        node.left.y = node.y + gap;    // 垂直位置在父节点正下方
        console.log(`设置 ${node.id} 的左子节点 ${node.left.id} 位置为 (${node.left.x}, ${node.left.y})`);
        calculateHorizontalPositions(node.left, level + 1, gap);
    }
    
    // 再处理右子节点，确保水平关系正确
    if (node.right) {
        node.right.x = node.x + gap;   // 水平位置在父节点正右方
        node.right.y = node.y;         // 垂直位置与父节点相同
        console.log(`设置 ${node.id} 的右子节点 ${node.right.id} 位置为 (${node.right.x}, ${node.right.y})`);
        calculateHorizontalPositions(node.right, level + 1, gap);
    }
    
    // 检查并解决节点重叠问题
    checkAndResolveOverlaps(node, gap);
}

// 检查并解决节点重叠问题
function checkAndResolveOverlaps(node, gap) {
    if (!node || (!node.left && !node.right)) return;
    
    // 检查左右子树是否有重叠
    if (node.left && node.right) {
        const leftSubtreeBounds = getNodeBounds(node.left);
        const rightSubtreeBounds = getNodeBounds(node.right);
        
        // 使用更小的间隔来检测重叠，使布局更紧凑
        const minSpacing = gap * 0.6; // 减小最小间距要求
        
        // 如果左子树的最右边界与右子树的最左边界有重叠
        if (leftSubtreeBounds.maxX > rightSubtreeBounds.minX - minSpacing) {
            // 向右移动右子树以避免重叠，但移动距离更小
            const overlap = leftSubtreeBounds.maxX - (rightSubtreeBounds.minX - minSpacing);
            adjustTreePosition(node.right, overlap + minSpacing);
        }
    }
    
    // 递归检查子树
    if (node.left) checkAndResolveOverlaps(node.left, gap);
    if (node.right) checkAndResolveOverlaps(node.right, gap);
}

// 调整左子树的水平位置，避免与右子树重叠
function adjustLeftSubtreeHorizontal(node, parentX, gap) {
    if (!node) return;
    
    // 对于右子节点的左子树，应该保持在父节点正下方，不需要额外调整
    
    // 递归调整子节点
    if (node.left) {
        node.left.x = node.x;
        adjustLeftSubtreeHorizontal(node.left, node.x, gap);
    }
    
    if (node.right) {
        node.right.x = node.x + gap;
        // 不要设置右子节点的垂直位置，让verticalPositions函数处理
        calculateHorizontalPositions(node.right, 0, gap);
        
        // 对于多层嵌套的右子树的左子树，确保它们保持在正确的垂直位置
        if (node.right.left) {
            // 不调整右子节点的左子树的水平位置，让它保持在父节点正下方
            node.right.left.x = node.right.x;
        }
    }
}

// 计算节点的垂直位置
function calculateVerticalPositions(node, y, gap) {
    // 这个函数不再需要，因为我们已经在calculateHorizontalPositions中正确设置了所有节点的位置
    // 保留此函数以确保兼容性，但不执行任何操作
}

// 获取树的边界（最左和最右x坐标）
function getTreeBounds(node) {
    if (!node) {
        return { minX: Infinity, maxX: -Infinity };
    }
    
    const leftBounds = getTreeBounds(node.left);
    const rightBounds = getTreeBounds(node.right);
    
    return {
        minX: Math.min(node.x, leftBounds.minX, rightBounds.minX),
        maxX: Math.max(node.x, leftBounds.maxX, rightBounds.maxX)
    };
}

// 调整整棵树的位置
function adjustTreePosition(node, offsetX) {
    if (!node) return;
    
    node.x += offsetX;
    
    adjustTreePosition(node.left, offsetX);
    adjustTreePosition(node.right, offsetX);
}

// 绘制森林
function drawForest(ctx, canvas, forest) {
    // 清除画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // 调整画布大小以适应所有树
    const bounds = getForestBounds(forest);
    const requiredWidth = Math.max(bounds.maxX + 100, canvas.width);
    const requiredHeight = Math.max(bounds.maxY + 100, canvas.height);
    
    if (canvas.width < requiredWidth || canvas.height < requiredHeight) {
        canvas.width = requiredWidth;
        canvas.height = requiredHeight;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    
    // 绘制每棵树
    for (let root of forest) {
        drawTree(ctx, root);
    }
}

// 获取森林的边界
function getForestBounds(forest) {
    if (!forest || forest.length === 0) {
        return { minX: 0, minY: 0, maxX: 0, maxY: 0 };
    }
    
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    
    for (let root of forest) {
        const treeBounds = getNodeBounds(root);
        minX = Math.min(minX, treeBounds.minX);
        minY = Math.min(minY, treeBounds.minY);
        maxX = Math.max(maxX, treeBounds.maxX);
        maxY = Math.max(maxY, treeBounds.maxY);
    }
    
    return { minX, minY, maxX, maxY };
}

// 获取节点及其子树的边界
function getNodeBounds(node) {
    if (!node) {
        return { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
    }
    
    const leftBounds = getNodeBounds(node.left);
    const rightBounds = getNodeBounds(node.right);
    
    return {
        minX: Math.min(node.x, leftBounds.minX, rightBounds.minX),
        minY: Math.min(node.y, leftBounds.minY, rightBounds.minY),
        maxX: Math.max(node.x, leftBounds.maxX, rightBounds.maxX),
        maxY: Math.max(node.y, leftBounds.maxY, rightBounds.maxY)
    };
}

// 绘制单棵树
function drawTree(ctx, node) {
    if (!node) return;
    
    // 先递归计算所有子节点的尺寸信息，但不绘制
    if (node.left) {
        // 先为左子节点计算尺寸
        calculateNodeDimensions(ctx, node.left);
    }
    
    if (node.right) {
        // 先为右子节点计算尺寸
        calculateNodeDimensions(ctx, node.right);
    }
    
    // 绘制当前节点
    drawNode(ctx, node.x, node.y, node.id, node);
    
    // 绘制连接线
    if (node.left) {
        drawVerticalLine(ctx, node.x, node.y, node.left.x, node.left.y, node, node.left);
        drawTree(ctx, node.left);
    }
    
    if (node.right) {
        drawHorizontalLine(ctx, node.x, node.y, node.right.x, node.right.y, node, node.right);
        drawTree(ctx, node.right);
    }
}

// 预先计算节点的尺寸信息
function calculateNodeDimensions(ctx, node) {
    if (!node) return;
    
    // 设置字体
    ctx.font = '14px Arial';
    
    // 获取文本宽度
    const textMetrics = ctx.measureText(node.id);
    const padding = 10;
    const width = textMetrics.width + padding * 2;
    const height = 30; // 固定高度
    
    // 保存节点的尺寸信息
    node.width = width;
    node.height = height;
    
    // 递归计算子节点的尺寸
    if (node.left) {
        calculateNodeDimensions(ctx, node.left);
    }
    
    if (node.right) {
        calculateNodeDimensions(ctx, node.right);
    }
}

// 绘制节点
function drawNode(ctx, x, y, label, node) {
    // 设置字体
    ctx.font = '14px Arial';
    
    // 获取文本宽度
    const textMetrics = ctx.measureText(label);
    const padding = 10;
    const width = textMetrics.width + padding * 2;
    const height = 30; // 固定高度
    
    // 保存节点的尺寸信息，用于位置计算
    if (node) {
        node.width = width;
        node.height = height;
    }
    
    // 绘制圆角矩形背景
    ctx.fillStyle = '#3498db';
    ctx.beginPath();
    ctx.moveTo(x - width/2 + 5, y - height/2);
    ctx.arcTo(x + width/2, y - height/2, x + width/2, y + height/2, 5);
    ctx.arcTo(x + width/2, y + height/2, x - width/2, y + height/2, 5);
    ctx.arcTo(x - width/2, y + height/2, x - width/2, y - height/2, 5);
    ctx.arcTo(x - width/2, y - height/2, x + width/2, y - height/2, 5);
    ctx.closePath();
    ctx.fill();
    
    // 绘制节点边框
    ctx.strokeStyle = '#2980b9';
    ctx.lineWidth = 2;
    ctx.stroke();
    
    // 绘制节点标签
    ctx.fillStyle = 'white';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x, y);
    
    // 返回节点的尺寸信息
    return { width, height };
}

// 绘制垂直连接线（左子树）
function drawVerticalLine(ctx, x1, y1, x2, y2, parentNode, childNode) {
    // 使用节点实际的高度信息，如果没有则使用默认值
    const parentHeight = parentNode && parentNode.height ? parentNode.height : 30;
    const childHeight = childNode && childNode.height ? childNode.height : 30;
    const parentHalfHeight = parentHeight / 2;
    const childHalfHeight = childHeight / 2;
    
    ctx.strokeStyle = '#e74c3c'; // 左分支用红色
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    // 从父节点底部到子节点顶部的垂直线
    ctx.moveTo(x1, y1 + parentHalfHeight);
    ctx.lineTo(x2, y2 - childHalfHeight);
    
    ctx.stroke();
    
    // 绘制箭头
    drawArrow(ctx, x2, y2 - childHalfHeight, 0, 90); // 向下箭头
}

// 绘制水平连接线（右子树）
function drawHorizontalLine(ctx, x1, y1, x2, y2, parentNode, childNode) {
    // 确保节点对象存在且有尺寸信息
    if (!parentNode || !childNode) {
        console.warn('缺少节点对象或尺寸信息');
        return;
    }
    
    // 使用节点实际的宽度信息
    const parentWidth = parentNode.width || 50;
    const childWidth = childNode.width || 50;
    const parentHalfWidth = parentWidth / 2;
    const childHalfWidth = childWidth / 2;
    
    ctx.strokeStyle = '#2ecc71'; // 右分支用绿色
    ctx.lineWidth = 2;
    ctx.beginPath();
    
    // 从父节点右侧到子节点左侧的水平线，确保箭头精确连接到节点边框
    ctx.moveTo(x1 + parentHalfWidth, y1);
    ctx.lineTo(x2 - childHalfWidth, y2);
    
    ctx.stroke();
    
    // 绘制箭头
    drawArrow(ctx, x2 - childHalfWidth, y2, 0, 0); // 向右箭头
}

// 绘制箭头
function drawArrow(ctx, x, y, offset, angle) {
    const arrowSize = 10;
    ctx.save();
    ctx.translate(x + offset, y);
    ctx.rotate((angle * Math.PI) / 180);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-arrowSize, -arrowSize / 2);
    ctx.lineTo(-arrowSize, arrowSize / 2);
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle;
    ctx.fill();
    ctx.restore();
}