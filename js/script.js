// script.js
document.addEventListener("DOMContentLoaded", () => {
    configurarDestinosPwa();
    inicializarTema();
    document.getElementById("current-year").textContent = new Date().getFullYear();
    consultar();
    // setInterval(consultar, 60000);
});

function pwaInstalado() {
    return window.matchMedia("(display-mode: standalone)").matches ||
        window.navigator.standalone === true;
}

function targetExterno() {
    return pwaInstalado() ? "_self" : "_blank";
}

function configurarDestinosPwa() {
    if (!pwaInstalado()) {
        return;
    }

    document.querySelectorAll('a[target="_blank"], form[target="_blank"]').forEach(element => {
        element.target = "_self";
    });
}

function inicializarTema() {
    const temaSalvo = localStorage.getItem("preferencia-tema");
    const temaInicial = temaSalvo === "light" || temaSalvo === "dark"
        ? temaSalvo
        : window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";

    aplicarTema(temaInicial);

    document.getElementById("theme-toggle").addEventListener("click", () => {
        const proximoTema = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
        localStorage.setItem("preferencia-tema", proximoTema);
        aplicarTema(proximoTema);
    });
}

function aplicarTema(tema) {
    const temaEscuro = tema === "dark";
    document.documentElement.dataset.theme = tema;
    document.getElementById("theme-icon").textContent = temaEscuro ? "☀" : "☾";
    document.getElementById("theme-label").textContent = temaEscuro ? "Modo claro" : "Modo escuro";
    document.getElementById("theme-toggle").setAttribute("aria-label", temaEscuro ? "Ativar modo claro" : "Ativar modo escuro");
    document.getElementById("theme-toggle").setAttribute("aria-pressed", String(temaEscuro));
    document.querySelector('meta[name="theme-color"]').setAttribute("content", temaEscuro ? "#0c1220" : "#f3f6fb");
}

async function consultar() {
    // consultarDOJB();
    consultarDOU();
    consultarDOESP();
    // consultarDOSP();
}

function extrairResultadosJusbrasil(data) {
    const root = data?.props?.pageProps?.__APOLLO_STATE__?.ROOT_QUERY?.root || {};
    const searchKey = Object.keys(root).find((key) => key.startsWith("searchHaystackSerp("));
    const searchResult = searchKey ? root[searchKey] : null;

    return (searchResult?.content?.components?.[0]?.components || [])
        .filter((item) => item?.fields)
        .map((item) => {
            const fields = item.fields;
            return {
                title: fields.title || "",
                pubDate: fields.date ? new Date(fields.date).toLocaleDateString("pt-BR") : "",
                artType: fields.author?.name || "",
                hierarchyStr: fields.author?.name || "",
                url: fields.url || "",
                urlTitle: fields.url || ""
            };
        });
}

async function consultarDOJB() {
    let intervalId;
    try {
        const boxTotal = document.getElementById("dojb-total");
        const boxBtn = document.getElementById("dojb-btn");
        const box = document.getElementById("dojb");

        boxTotal.innerHTML = "";
        boxBtn.style.display = "none";
        box.innerHTML = "<p class='loading'>Consultando</p>";

        let dots = 0;
        intervalId = setInterval(() => {
            dots = (dots + 1) % 4;
            box.innerHTML = `<p class='loading'>Consultando${".".repeat(dots)}</p>`;
        }, 500);

        const url = 'https://www.jusbrasil.com.br/diarios/busca?o=data&p=1&q=%22Carlos+Henrique+Araujo+Alves%22';
        const res = await fetch(url);
        const html = await res.text();

        // Configuração para usar a API interna (api/jusbrasil.js) para contornar restrições de CORS
        // const apiUrl = '/api/jusbrasil';
        // const res = await fetch(apiUrl);
        // if (!res.ok) throw new Error(`Erro na API: ${res.status}`);
        // const data = await res.json();
        // const html = data.html;

        const parser = new DOMParser();
        const doc = parser.parseFromString(html, "text/html");

        clearInterval(intervalId);

        const scriptTag = doc.querySelector("#__NEXT_DATA__");
        if (!scriptTag) {
            boxBtn.style.display = "inline-block";
            box.innerHTML = html;
            // box.innerHTML = "<p>Não foi possível encontrar resultados.</p>";
            return;
        }

        const data = JSON.parse(scriptTag.textContent);
        const resultados = extrairResultadosJusbrasil(data);

        if (resultados.length === 0) {
            boxBtn.style.display = "inline-block";
            box.innerHTML = "<p>Nenhum resultado encontrado.</p>";
        } else {
            boxTotal.innerHTML = `(${resultados.length} resultados)`;
            boxBtn.style.display = "inline-block";
            box.innerHTML = "";
            resultados.forEach(item => {
                box.innerHTML += `
          <div class="item">
            <b>${item.title}</b> (${item.pubDate})<br>
            <i>${item.artType}</i><br>
            <small>${item.hierarchyStr}</small><br>
            <a href="${item.url}" target="${targetExterno()}" rel="noopener noreferrer">Acessar publicação</a>
          </div>
        `;
            });
        }

    } catch (e) {
        console.error(e);
        clearInterval(intervalId);
        document.getElementById("dojb").innerHTML = `
            <p>Erro na consulta.</p>
            <p>Acesse diretamente no Jusbrasil: <a href="https://www.jusbrasil.com.br/diarios/busca?o=data&q=%22Carlos+Henrique+Araujo+Alves%22" target="${targetExterno()}" rel="noopener noreferrer">Jusbrasil</a></p>
        `;
    }
}

async function consultarDOU() {
    let intervalId;
    try {
        const boxTotal = document.getElementById("dou-total");
        const boxBtn = document.getElementById("dou-btn");
        const box = document.getElementById("dou");

        boxTotal.innerHTML = "";
        boxBtn.style.display = "none";
        box.innerHTML = "<p class='loading'>Consultando</p>";

        let dots = 0;
        intervalId = setInterval(() => {
            dots = (dots + 1) % 4;
            box.innerHTML = `<p class='loading'>Consultando${".".repeat(dots)}</p>`;
        }, 500);

        const url = 'https://www.in.gov.br/consulta/-/buscar/dou?q=%22carlos+henrique+ara%C3%BAjo+alves%22&s=todos&exactDate=all&sortType=0';
        const res = await fetch(url);
        if (!res.ok) {
            throw new Error(`A consulta ao DOU respondeu com HTTP ${res.status}`);
        }

        const html = await res.text();

        const parser = new DOMParser();
        const doc = parser.parseFromString(html, "text/html");

        clearInterval(intervalId);

        const scriptTag = doc.querySelector("#_br_com_seatecnologia_in_buscadou_BuscaDouPortlet_params");
        if (!scriptTag) {
            throw new Error("A resposta do DOU não contém os dados de resultados esperados");
        }

        const data = JSON.parse(scriptTag.textContent);
        const resultados = data.jsonArray || [];

        if (resultados.length === 0) {
            boxBtn.style.display = "grid";
            box.innerHTML = "<p>Nenhum resultado encontrado.</p>";
        } else {
            boxTotal.innerHTML = `(${resultados.length} resultados)`;
            boxBtn.style.display = "grid";
            box.innerHTML = "";
            resultados.forEach(item => {
                box.innerHTML += `
          <div class="item">
            <b>${item.title}</b> (${item.pubDate})<br>
            <i>${item.artType}</i><br>
            <small>${item.hierarchyStr}</small><br>
            <a href="https://www.in.gov.br/en/web/dou/-/${item.urlTitle}" target="${targetExterno()}" rel="noopener noreferrer">Acessar publicação</a>
          </div>
        `;
            });
        }

    } catch (e) {
        console.error(e);
        clearInterval(intervalId);
        mostrarAlternativasDOU(
            document.getElementById("dou"),
            document.getElementById("dou-btn")
        );
    }
}

function mostrarAlternativasDOU(box, refreshButton) {
    refreshButton.style.display = "grid";
    box.innerHTML = `
        <p class="error-message" role="status">Não foi possível consultar automaticamente. Tente abrir a busca:</p>
        <div class="fallback-actions">
            <a id="btnBuscaDOU" href="https://www.in.gov.br/consulta/-/buscar/dou?q=%22carlos+henrique+ara%C3%BAjo+alves%22&s=todos&exactDate=all&sortType=0" target="${targetExterno()}" rel="noopener noreferrer">
                <span class="icon" aria-hidden="true">↗</span> Abrir resultado no DOU
            </a>
            <a id="btnBuscaDOUalternativo" href="https://pesquisa.in.gov.br/imprensa/core/start.action" target="${targetExterno()}" rel="noopener noreferrer">
                <span class="icon" aria-hidden="true">↗</span> Abrir busca alternativa
            </a>
        </div>
    `;
}

async function consultarDOESP() {
    let intervalId;
    try {
        const boxTotal = document.getElementById("doesp-total");
        const boxBtn = document.getElementById("doesp-btn");
        const box = document.getElementById("doesp");

        boxTotal.innerHTML = "";
        boxBtn.style.display = "none";
        box.innerHTML = "<p class='loading'>Consultando</p>";

        let dots = 0;
        intervalId = setInterval(() => {
            dots = (dots + 1) % 4;
            box.innerHTML = `<p class='loading'>Consultando${".".repeat(dots)}</p>`;
        }, 500);

        const fromDate = formatDate(new Date(1890, 0, 1));
        const toDate = formatDate(new Date());
        const url = `https://do-api-web-search.doe.sp.gov.br/v2/advanced-search/publications?periodStartingDate=personalized&PageNumber=1&Terms%5B0%5D=carlos%20henrique%20ara%C3%BAjo%20alves&Terms%5B1%5D=carlos%20henrique%20araujo%20alves&FromDate=${fromDate}&ToDate=${toDate}&PageSize=10000&SortField=Date`;
        const res = await fetch(url);
        if (!res.ok) {
            throw new Error(`A consulta ao DOESP respondeu com HTTP ${res.status}`);
        }

        const data = await res.json();

        clearInterval(intervalId);

        if (data.items.length === 0) {
            boxBtn.style.display = "grid";
            box.innerHTML = "<p>Nenhum resultado encontrado.</p>";
        } else {
            boxTotal.innerHTML = `(${data.items.length} resultados)`;
            boxBtn.style.display = "grid";
            box.innerHTML = "";
            const resultados = data.items.sort((a, b) => new Date(b.date) - new Date(a.date));
            resultados.forEach(item => {
                box.innerHTML += `
            <div class="item">
                <b>${item.title}</b> (${new Date(item.date).toLocaleDateString("pt-BR")})<br>
                <i>${item.publicationTypeId === "53af8d5d-53db-490b-974e-0a0b20a96dde" ? "Edital" : "Publicação"}</i><br>
                <small>${item.hierarchy}</small><br>
                <a href="https://www.doe.sp.gov.br/${item.slug}" target="${targetExterno()}" rel="noopener noreferrer">Acessar publicação</a>
            </div>
            `;
            });
        }
    } catch (e) {
        console.error(e);
        clearInterval(intervalId);
        mostrarAlternativasDOESP(
            document.getElementById("doesp"),
            document.getElementById("doesp-btn")
        );
    }
}

function mostrarAlternativasDOESP(box, refreshButton) {
    refreshButton.style.display = "grid";
    box.innerHTML = `
        <p class="error-message" role="status">Não foi possível consultar automaticamente. Acesse a página oficial:</p>
        <div class="fallback-actions">
            <a id="btnBuscaDOESP" href="https://www.doe.sp.gov.br/busca-avancada" target="${targetExterno()}" rel="noopener noreferrer">
                <span class="icon" aria-hidden="true">↗</span> Abrir busca oficial do DOESP
            </a>
        </div>
    `;
}

async function consultarDOSP() {
    let intervalId;
    try {
        const loadingText = document.getElementById("dosp-loading");
        const boxBtn = document.getElementById("dosp-btn");
        const box = document.getElementById("dosp");
        const boxInner = document.getElementById("inner-box");
        const iframe = document.getElementById("iframe1");

        loadingText.textContent = "Consultando";
        boxInner.style.display = "none";
        boxBtn.style.display = "none";
        box.style.display = "flex";

        let dots = 0;
        intervalId = setInterval(() => {
            dots = (dots + 1) % 4;
            loadingText.textContent = "Consultando" + ".".repeat(dots);
        }, 500);

        iframe.addEventListener("load", function onLoad() {
            clearInterval(intervalId);

            boxInner.style.display = "flex";
            boxBtn.style.display = "inline-block";
            box.style.display = "none";
            iframe.removeEventListener("load", onLoad);
        });

        document.getElementById("formBusca").submit();
    } catch (e) {
        console.error(e);
        clearInterval(intervalId);
        document.getElementById("dosp").innerHTML = `
            <p>Erro na consulta.</p>
            <p>Acesse diretamente no Diário Oficial da Cidade de São Paulo: <a href="https://diariooficial.prefeitura.sp.gov.br/md_epubli_controlador.php?acao=materias_pesquisar" target="${targetExterno()}" rel="noopener noreferrer">DOSP</a></p>
        `;
    }
}

function formatDate(date) {
    const y = date.getFullYear();
    const m = date.getMonth() + 1;
    const d = date.getDate();
    return `${y}-${m}-${d}`;
}