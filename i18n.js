// 确保页面加载完成后执行
function initI18n() {
    // 定义中英文翻译映射
    const translations = {
        'zh-CN': {
            'title': '二维关系可视化工具',
            'h1': '二维关系可视化工具',
            'toolIntro': '工具介绍：',
            'toolDesc': '本工具可以用来可视化具有2个维度的关系图，如函数流程与调用关系图、家庭直系与旁系关系图等。',
            'usageGuide': '使用说明：',
            'verticalRel': '表示竖直维度关系',
            'horizontalRel': '表示水平维度关系',
            'cascadeSupport': '支持级联，如 表示B是A的水平关系，C是B的竖直关系',
            'multiLine': '支持多行输入，可同时表示多组关系',
            'previewTip': '输入完成后，点击预览按钮查看可视化效果',
            'inputLabel': '输入关系代码：',
            'previewBtn': '预览'
        },
        'en-US': {
            'title': '2D Relationship Visualization Tool',
            'h1': '2D Relationship Visualization Tool',
            'toolIntro': 'Tool Introduction:',
            'toolDesc': 'This tool can be used to visualize 2-dimensional relationship diagrams, such as function flow and call relationship diagrams, family direct and collateral relationship diagrams, etc.',
            'usageGuide': 'Usage Instructions:',
            'verticalRel': 'represents vertical dimension relationship',
            'horizontalRel': 'represents horizontal dimension relationship',
            'cascadeSupport': 'supports cascading, e.g. <code>A->B=>C</code> means B is the horizontal relationship of A, and C is the vertical relationship of B',
            'multiLine': 'supports multi-line input, can represent multiple groups of relationships at the same time',
            'previewTip': 'After inputting, click the preview button to view the visualization effect',
            'inputLabel': 'Input relationship code:',
            'previewBtn': 'Preview'
        }
    };
    
    // 英文示例代码
    const enSampleCode = 'A->B->C\nA=>D->E';
    
    // 中文示例代码
    const cnSampleCode = '玄烨=>胤禔->胤礽->胤禛->胤禩->胤祥\n胤禛=>弘时->弘历\n胤祥=>弘昌\n弘历=>永琪->颙琰\n颙琰=>旻宁';
    
    // 检测用户IP是否来自中国
    function isChineseIP() {
        // 在实际环境中，这里应该调用IP地理位置API
        // 由于是本地演示，我们使用一个简单的模拟方法
        // 随机选择70%的概率为中国IP，30%为非中国IP
        return Math.random() < 0.7;
    }
    
    // 设置当前语言
    function setLanguage(lang) {
        console.log('设置语言为:', lang);
        
        // 更新文本内容
        document.title = translations[lang]['title'];
        
        const h1Element = document.querySelector('h1');
        if (h1Element) {
            h1Element.textContent = translations[lang]['h1'];
            console.log('更新h1标题');
        }
        
        const firstP = document.querySelector('.instructions p:first-child');
        if (firstP) {
            const strongElement = firstP.querySelector('strong');
            if (strongElement) {
                strongElement.textContent = translations[lang]['toolIntro'];
            }
            // 直接设置完整的段落内容，确保完全替换中文文本
            firstP.innerHTML = '<strong>' + translations[lang]['toolIntro'] + '</strong> ' + translations[lang]['toolDesc'];
            console.log('更新工具介绍');
        }
        
        const secondP = document.querySelector('.instructions p:nth-child(2)');
        if (secondP) {
            const strongElement = secondP.querySelector('strong');
            if (strongElement) {
                strongElement.textContent = translations[lang]['usageGuide'];
            }
            console.log('更新使用说明标题');
        }
        
        const listItems = document.querySelectorAll('.instructions ul li');
        if (listItems.length >= 5) {
            listItems[0].innerHTML = '<code>A=&gt;B</code> ' + translations[lang]['verticalRel'];
            listItems[1].innerHTML = '<code>A-&gt;B</code> ' + translations[lang]['horizontalRel'];
            listItems[2].innerHTML = translations[lang]['cascadeSupport'];
            listItems[3].textContent = translations[lang]['multiLine'];
            listItems[4].textContent = translations[lang]['previewTip'];
            console.log('更新使用说明列表');
        }
        
        const labelElement = document.querySelector('label[for="treeCode"]');
        if (labelElement) {
            labelElement.textContent = translations[lang]['inputLabel'];
            console.log('更新输入标签');
        }
        
        const previewBtn = document.getElementById('previewBtn');
        if (previewBtn) {
            previewBtn.textContent = translations[lang]['previewBtn'];
            console.log('更新预览按钮');
        }
        
        // 更新示例代码
        const treeCodeInput = document.getElementById('treeCode');
        if (treeCodeInput) {
            const isDefaultContent = treeCodeInput.classList.contains('placeholder-text');
            
            if (isDefaultContent) {
                treeCodeInput.value = lang === 'zh-CN' ? cnSampleCode : enSampleCode;
                console.log('更新示例代码');
                
                // 触发重新预览
                setTimeout(function() {
                    if (previewBtn) {
                        const event = new MouseEvent('click', {
                            bubbles: true,
                            cancelable: true,
                            view: window
                        });
                        previewBtn.dispatchEvent(event);
                        console.log('触发重新预览');
                    }
                }, 100);
            }
        }
        
        // 更新HTML lang属性
        document.documentElement.lang = lang;
        console.log('语言切换完成');
    }
    
    // 初始语言设置
    const defaultLang = isChineseIP() ? 'zh-CN' : 'en-US';
    setLanguage(defaultLang);
    
    // 添加语言切换事件监听
    document.getElementById('cnLink').addEventListener('click', function(e) {
        e.preventDefault();
        setLanguage('zh-CN');
    });
    
    document.getElementById('enLink').addEventListener('click', function(e) {
        e.preventDefault();
        setLanguage('en-US');
    });
    
    // 修改tree.js中的默认内容处理逻辑
    const treeCodeInput = document.getElementById('treeCode');
    let isDefaultContent = true;
    
    // 重写输入框的点击事件
    treeCodeInput.onclick = function() {
        if (isDefaultContent) {
            this.value = '';
            this.classList.remove('placeholder-text');
            isDefaultContent = false;
        }
    };
    
    // 重写输入事件
    treeCodeInput.oninput = function() {
        if (this.value.trim() !== '') {
            isDefaultContent = false;
            this.classList.remove('placeholder-text');
        }
    };
}

// 在页面加载完成后初始化国际化功能
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initI18n);
} else {
    // 页面已经加载完成，直接初始化
    initI18n();
}