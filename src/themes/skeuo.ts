/*
 * Equiflux, a port of Equicord to Fluxer
 * SkeuoFlux theme. Based on SkeuoCord by Marda33, ported with permission.
 * SPDX-License-Identifier: GPL-3.0-or-later
 */

import type { Theme } from "./index";

// Embedded images from SkeuoCord, used verbatim
const SWITCH_OFF = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAYCAIAAAAH5iiXAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsEAAA7BAbiRa+0AAAVTSURBVEhLpZZdTFxFFMfZu7t37+5d7C5uKfLRwoMIplBqE7U+IIXqi1+Jb8avWPpkjErkxZhoYlONT+pzBUpLYzS+qfGrNFA+qqYYUipLeWkXSiOwbRfYe3fZj7v+5t7dFZeloenZk9mZM2fOf86ZM+eObfDcuZINZOOXpYxhZMRfhlZ07oZsEH+SRJs1mPm/EdvQ0FBU0+mlUilJkgzDcMmyYaSnpi5fujQVmgstLi4xZWlvkxwOx65d5Xt272lubmpq2itJ9vVEwjLOFApe1QPwsKZpDLDONhOJxOTk5Pc//BjVNEVRZKeMqmS3mwa3S0Y6jbVEMhGPx72q+tyzz7S0tMiyTPAsYFVVTWBdACcSSRb09PbNzs6qXq+iuK1w3QuBFI/HtGi0vr6+88gbOCDLTuSqB+DhYV3TjUwmpuuff/FlJBK5b4ePsORXQuLEtr0J9POttZAIr65EfD5f17vvuD0eyWbzqLQlNlRSqeSJnp6VlVWfv8xut1sLWJ5OG6lkMp1O07eEdyALDxjijEGTU6xlCrMYBwIhcIAKz4jw+eGRubl5n9+Pr5YViE0nk4m+3hPJZJJ+VroFWagCMJmofKDiydZWuLKigiFCpjAOBEDAoSyA2dTZwUG/z4+vAFtkmSO9QaW1htm5TcQUdgDYGbj/s0+Pd7/X9VD9g3B3dxdDhEyhAARAZvxKHEbGuDgxgT+yojD+jzha002AhbNYzwFsJuKbNtKBQODYxx+dGjgzNHTe7hAXIZ1Kt7W1fnL82PsffHg7ctulKFwW4Do62qWMkQkGZ9xuD3EvylywAkkBi9JgZMB4+603+08PjI6OqyoXVRWsehn2nuxnCgUYIODQl4j+wsICVzYbtQ1kuYjH/GVFWxA+11RVcVNHRsYwTcfhcMJ0GCKkU11VhRpAwAEq1kRWVlDJBnMDQ7R4LErf1ozbJGptXe3MlStOJ3ii4OSZIUKm6upqUQMIOEABzh+gxbYCJi/MzkadIsyJcs4oFshhhEyhkB8Cyl+J37+D1DAlmxaaRZQ2N1uEJa6C3R4KhWp2V2OHbBXfhRwzRMjUtVAINfrAASqs11TXcPvM0BYQdiXOmNYkgVCUCeY/i8vU/IOPPcpGBToZlxExYIiQqcXFZdQoKsCZBm1SQ0ODrusFuZpjakhSbH3TRJ4xQQEgfb759rv29rZH9u/TtDVdj8J0GB7uOMQUCqjpMQ04QEUiHDiw/6eff+EsOXlxKy0S91h4yZZpc5FlD0UIbNmlrK5pff2nX3zh+ScOPr5w4wbyqspKlvecPMWUy6VQszABHKD2zs6jFDUQpqeD3tJSEQKT6OAnhWFf897LfwdZlq/hmwlliASOx9cnJv6am7+OcG0t+sefF0fHLpBY3CKWh8PLHe2H6mrrGNrGxsZ1Pba+Hv+qp3dpKRzYWS4+Kyblyn0KixCmi/ubI24nhFsixQwzjUUKiEvFPm6Gl8vLA0c7j+CDx+MWtxB2yq7XX3tV9XqWw8vi6yGOXuIOyi6ZDxktfSRYugNz1HgtTltRXG4PTIchwvDNMMaBAMhCtI2NX4jFYuyOwyCPBs58ffXqtbKyAPXOdONeSde0W7fCVI9XXn6JrGZXCN1utwUcZ8BrhWvHY4XX1q+/nUWoekvF60dko3ivbJ8oyriBKS265nYrTz91mJcXpqjqRA4FhLbx8d9102OOhmhxNhwn5xoMBqeDM/PXF8LhMEPT4HYJC3ypaqqrHm5saGxstAxy3jxbSTEUPHg8OjZuaVtE8MUfd188JagDohSIWnBXhBVxjiLVSRZRwszUM+dMKin5F0Mi23vZKa9hAAAAAElFTkSuQmCC";
const SWITCH_ON = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAACgAAAAYCAIAAAAH5iiXAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsEAAA7BAbiRa+0AAAPPSURBVEhLrZbNbxtFGIf3y7v22jFJmtKKQFIRqBpCIyrBASQQEuLQQ8UVISEkBBckpKp/CJceAYleOHEAceihAhGFDwnUAmlDoCUQSlSVpDhNYq/t/ZjheXe2HzE9pHZ+Go1nZ8a/Z2bemZ21v5g7b90l2y4KllZKZeRaax6Kyt3KRpbtOI5LbqrE5i7ZX81faEZdSmmqHMdWSge+rdL44uKVhcXf/7p6/Z/1Rppmpvcu5Xnugf2jkxMHZ2ceOzrzuOP53Vgbc8+TcdTCQMCtKOYBd9vWcTf6aeHXz8/ON6OkHI74Qc0rVRy3lBvuVipL0qQdd5udaKMWlk4cf/6p2SN+EGptMyY6VEP/DjiOY5W1Pzjz2eXla9X6wXI4Kss1mAhTJ2q0tq4fnnrorTdecdyK7/vUG/CPrXZXw4y23jv98cZ2Wh89JLEp/ikxlojdClUfYq9sNVZGhrxT775WCeu241YrgWMxK61Zmfc/+nSzqYfHplzXy0k29Vkap3GLnLKp7EMYYos5CEBYAZV54Dv39fmVvxv1fZP0M8NESmdJd/vM6bfJKRe1fQlbzEEAkmlYgJlWFp/78vsH9k2ywvkQRdLbkqYkScgpm//3LcxBAMINqEMAfriwpJyKX67aDu13kkWyNGByyj2tfSQQgASnMocJ//Lbn5wcmeG9Eru9p2aQBAgcUMBqdXWN81qsyP/EjIvSXggQOKAS482tZsmvFC29kvNNXjwNLEDgJMay52QVcvN7pTRNe2oGTIZI0O2R4SG2uBnRDuXjkRjn5T0RIHAUALuPjB9Ik5Zp6JWVx3iPqAgQOKAOL7DpI4farYZZgR3Kd6Icp2JL7kECBA4ox9p75tgTrtVNk04xqtviLrUdlppcJj1wSuMOIHBAJcau57/04tOb/67wojBExCXu8JL1K1wS5JSpKNr6EuYgAGHKo+xqrxS88NyxifFhGqTHrcSCBJX6h59cIacs/x5AmIMABA5ofpxsxwuqb75+YijUjbVlTrfpyoQ5dlDJKd8e0P0mpRW2mIMAZD6GJHjyw0dGUDv5zquT47X1a5c60U3DluUmHgNMFysMscUcBFYyU4Yz/+1Cqy33VJYpwtDtNBcuXj577rtWJwtrY355qOSH7n1++mRZksRR3NmOmjeqZff4y8/OHj0clGsQ2Sp0qFZ8AUc5OM3Mx54qeXJDLy4tX1r64+rq2vqNjT4+9vaPjUw8/OCT04/OTE+xm5KUReUm1F4ODgHPffOz6W1EUERarmkur/zTR/GQ1+5assZyEeYx4gtX6nZ4WNZ/8w3c+nvpxSgAAAAASUVORK5CYII=";
const CHECK = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAIAAABvFaqvAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsMAAA7DAcdvqGQAAAKWSURBVDhPrVPba9NQHG5ykqbNNit1Pg21u5itZfPCZOCbMBUF8cEx8UIfBPGCbjIUnH+BgiJO0CEiIoiiiDJ89UV9FPRBnJe1HU4FL2vrtl7SJCfxO2maWXVu1X78SA7n/M6X7/vOCde1+ZSnGuA9Hq4qxXNVAhRVBxUrwh7LMi2L4oWxMwtFznthAIlJdUPLaPkpXc8yuhJXBdYghBoFNZdqX7losH9ruClg6PmiLmChimwtmppLr24LDg7s7Yg0b9rQYVEDJ1Zs4Jm5+crDOSyr2oInB6KUUtM0Hz1+QUTR7Zm9R9BoYd1kTRYT7M5bVNfy2VS7EjjRt8ewcfr8jZdvJ4ngA0exDWwMLALT0LVcASkWMkgUE7Z3TEMLcgkcP7rb/gw9O3Tz1diUXw4KosTzpMjgEsGv2rLMt6+3M9IkF3JpamgsFjvdSHPdscM7DYOizl28NRqf8dfWC16fywKwAFhZHuzs3b6+c42yP7pFWSGrmaSmzuAZbqzpP9TLTJvmhct3Xiey/pp6UfTxHHH22uUo4kBOxHsjT9HN81zfwR1KyDedeq+E/EcO9CBdYGj47pvxnFxbL5ZrKYI0hrvtgQdrn799j429W7e2FQF3dUYsmonu2oYxcOnqg7GJ/FwsAAmFuxEpG/Jo8H6ZnI7HYjCIzUpLY5Fl+NpI7INq5yKhrXSeZQVFG21GgNkjgvQ1mUnE48sblkiSF06vXH+Y+KjJtUt/z+XnIk0RlwhwuJJp9dnz0Uhrw+37T8Y/6X9xNIvunjP2fXGuDYB/CseOO4gLgRMQvTIRvPiGszwHYNhR54KpQhj+OgiR5MVERC7EbZurSsdfDpY7EYgg4jmPoxJm/7X/LCj6ReM/1p+tVQyO+wFlPTQeEJZKQgAAAABJRU5ErkJggg==";
const KEY = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAXCAIAAABF+LJYAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADr8AAA6/ATgFUyQAAABFSURBVBhXLYnJDYBADAOd7AdoBQlRBRIv+i/G9iYrHqPxgef90nDCSNs/WpbKBYvOElPsziS5vt7u68S2HyMiBoAiEsAE2rYuYTsScb8AAAAASUVORK5CYII=";
const KEY_DOWN = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB4AAAAeCAIAAAC0Ujn1AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADsEAAA7BAbiRa+0AAACZSURBVEhL7dXBCoJQEIXhORdLzEpKLoliYollFkTv/3C5OI9wZhN9DJd/NauBa3+/AGaBqYYQEqYaklXKVMM6zZhqyDZbphryXcFUw744MtVwKCNTDWWsmGqIVcNUw6k+M9VQtz1TDW03MNXQXW5MNfTDxFTDdZyZahinF1MN9/nNVPP6YhZ4PD9MtYAAp1keL76rvcbtQsy+xH0HAp4RA80AAAAASUVORK5CYII=";
const TB_CLOSE = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAoCAYAAADt5povAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADr8AAA6/ATgFUyQAAAAYdEVYdFNvZnR3YXJlAFBhaW50Lk5FVCA1LjEuN4vW9zkAAAC2ZVhJZklJKgAIAAAABQAaAQUAAQAAAEoAAAAbAQUAAQAAAFIAAAAoAQMAAQAAAAIAAAAxAQIAEAAAAFoAAABphwQAAQAAAGoAAAAAAAAAjXYBAOgDAACNdgEA6AMAAFBhaW50Lk5FVCA1LjEuNwADAACQBwAEAAAAMDIzMAGgAwABAAAAAQAAAAWgBAABAAAAlAAAAAAAAAACAAEAAgAEAAAAUjk4AAIABwAEAAAAMDEwMAAAAABFnbX2F+hlrAAAA5FJREFUWEftlb9vGmcYxz/YPjumtql/CDvHG50qMuAOKfJQiZEpQ4ZsiTJ4s6UsFZKlMkOyIJAsVYyMnuz/ASbEUAk1HSKQUhlVto/ahIPY1D5M3evQBwsTg61sVflKj0733vd5v8/7Pj8ORhhhhP8dXP0Lfej/7vS9d3EvnuM4nxF7MQaMyxPgCvhbrJ/X5SLfu9wbGCY4BkwCD4ApifgSsIFOz2ZjgCa8STlpW3iX/aKO41xH3wuXRDsNLCaTyafBYHAVWAE8EsC42JSsrQSDwdVkMvkUWBTf8Vuu+la4JOKHqVRq4/j42C6VSh/8fv8LYA3wAXNiPmDN7/e/KJfLH05OTi5SqdQG8FD2uCE47IQuYDyXy1mWZX3yeDyPd3d3k4ZhPAEeActijwzDeLK3t5f0eDyPLcs6zeVyVs/p7n3CKbnCkFLqXbFYtPb39518Pn+glHoNPAOeKaVe5/P5g0ql4hSLRUsp9Q4Iie9Uv6Dj3Fq8AExIbgLAK5/P975QKDRKpZKTzWZNr9f71uv1vs1ms2apVHIKhULD5/O9B16Jj0f2uIG7qlQTRx+w5vP5ftzZ2dHn5+dnDw8PmwBKqa8bjcbZ+vq6eXR0lAR+AY6AT33VDHcIInl4AMwDBvC9rus/ZDKZlYWFhWkAy7IuNjc3/zBNMw38DPwONKQtrvo3HFQ0XTjAX9JXF8BH27ZzZ2dnV7ZtY9s2rVbryrbtHPBROG3xGZisYYIuudZpYEbXdW86nX7u8XhmarVau1artefm5mbS6fRzXde9wIxwtf5i6cUgwe6kmQVWlFKBRCIRdbvdS/V6/TwSidQjkUi9Xq+fu93upUQiEVVKBaQ6Z8X31r1vW+ydNEuGYQTi8fgbTdO8zWazFY1GzWq1mqlWq5loNGo2m82WpmneeDz+xjCMwF2T5rOFnj5cDAQC321tbWU0TdM7nU4rFosdmqb5E1AR7je6rkdisZjSNG2m0+mY29vbG+Vy+VfAkpxe53NQ0XQnxFg4HF4FvO12+zQWix2YppkEisBvYkXTNJOxWOyg3W6fAt5wOPztl06aZWAtFApVlFJF4CUQBPSeWarL2kulVDEUClVk3i4PmjSDIpiQPHhk4wngXBr6T/n1IMXxlfDc0hKnwruQ92sME3SJyKQY4nwpz97/YZfXHWWXPbwb/ThMkG4ee67FEaH+pr4v71/BYRN8hBFGGOG/iX8ATURqvejG0vUAAAAASUVORK5CYII=";
const TB_CLOSE_H = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAoCAIAAABihA14AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADr8AAA6/ATgFUyQAAAAYdEVYdFNvZnR3YXJlAFBhaW50Lk5FVCA1LjEuN4vW9zkAAAC2ZVhJZklJKgAIAAAABQAaAQUAAQAAAEoAAAAbAQUAAQAAAFIAAAAoAQMAAQAAAAIAAAAxAQIAEAAAAFoAAABphwQAAQAAAGoAAAAAAAAAjXYBAOgDAACNdgEA6AMAAFBhaW50Lk5FVCA1LjEuNwADAACQBwAEAAAAMDIzMAGgAwABAAAAAQAAAAWgBAABAAAAlAAAAAAAAAACAAEAAgAEAAAAUjk4AAIABwAEAAAAMDEwMAAAAABFnbX2F+hlrAAABAtJREFUSEvVVs9rVFcUPue+++aNHZlq0kz80aSUJENIKCgYaCWLYq3VVbUJ6EoIBUHdtVlIuzEgZK1LRTG60IW0XeuqFCz9ExoVIjOZceJkzCQmee/de8/XRZr4ZkZKi5NFP77NfYfz3fPO+e59j/8YGaF2Q4Go7VTNu7QD2yPaWvy7c3sqbX7QDmzT6wNtp4JIK8W5Lf7XKET4twMHmjoigBAJQESKWREp5n8Z3YA30d2dXAtggFBk3Tkj4rYCAAC3GQ2di0SEiIiYqElVJbshAgeKnNSNtQP5qvYXY/PaulhgQRYUC15btxibqvbtQL5ubOTEgUSQ1GmevgUiwB8e/vr+va/uzFS099KYZedCkVBk2bmXxlS0d/zunZP37/nDwxFggebpN1QKAsgBtWKxWijkhoZO3r79wvMW4rhmbM3YhTh+4XmnZmZyQ0PVYrFWLDpgKzFRaQKbhqC4Wv3m6JfF2Sfdg4Njt26WlCpEYSEKS0qN3brZPThY+HP21BdH42pVgTaykmgUJVJEPvNOpY44OX3ieOnZs1w+P37j+nPm58zjN67n8vn5p09Pnzh+xMlOpXzmjUOZ1OFHw58kByeABVZFFo15Eq7/6qmbDx507ttXmJ0lop58frFU+nZ8/HMn/ekdnb6fUUozN7mqeVDMrJgDpbJafxgEh2J7dmxsfm6uq7e3q7d3fm7u7NjYodjuD4Ks1oFSipmZWwfVDAIUoIlSxFlP9YNWlpfDMAzD8PXKSj8o66kUsd6cciuUgzTRQmLIurhVsXE6OHft6q5cbqFUWiiV3u/qOnftapwOVsWui4shtiXdQRosBZATGMGaczVja9o/Nj2dyeWq5fLFiYmLExPVcjmTyx2bnq5pv2bsmnNG4Bqdv2H+N0uBOEIEqVv7yteHpy6nOjqWKpVL5y8cjOKDUXzp/IWlSiXV0XF46vIrX9edjSCOIGhwqnemozPZDiuy5txSKjX84w969+71paWp777/zJiPguADrTuMufvw0aejozqbzY0cqjz+PXDO37zq3/Q0qSiAAA4Ienook4nq9SuTk6PG9AXBHq33aN0XBKPGXJmcjOp1ymRSPT1OZCMrCf5loG/LXwAsaFXconUP9+5bLpcPm3h/yt/leWlWRBRClpybj81jP5Xdu/dYudSpvYzyNBMnrMo/D3y8tSAiB8TAqpN1EUcUML+nVFqxZiYiC4SCNZEI8Ih2KJXxVIrZazQ//9QoCsARWcACROQxa2LFf3dNiARkCQ4gIs2smT1qKJOIFISSJLAS0uA0qTQpH+yBFJjABFZgD+RvRjVYCRG4SeRtJ4pIJdh0WfxzdAOq5avVBr6l0nfHNok23lpt4fb8S7Vs0wZuV6Xtx/9H9C/EkXm49Zyf2QAAAABJRU5ErkJggg==";
const TB_CLOSE_A = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAoCAIAAABihA14AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADr8AAA6/ATgFUyQAAAAYdEVYdFNvZnR3YXJlAFBhaW50Lk5FVCA1LjEuN4vW9zkAAAC2ZVhJZklJKgAIAAAABQAaAQUAAQAAAEoAAAAbAQUAAQAAAFIAAAAoAQMAAQAAAAIAAAAxAQIAEAAAAFoAAABphwQAAQAAAGoAAAAAAAAAjXYBAOgDAACNdgEA6AMAAFBhaW50Lk5FVCA1LjEuNwADAACQBwAEAAAAMDIzMAGgAwABAAAAAQAAAAWgBAABAAAAlAAAAAAAAAACAAEAAgAEAAAAUjk4AAIABwAEAAAAMDEwMAAAAABFnbX2F+hlrAAABAVJREFUSEvVVktoG1cUvee9GWlmZEv1P3KbRME4yHbsgCimTUq786qLlJqmm7QUEgLpKp9NN122AW/cNAXXEAihLcWrklVpujKhUAqJaSEQEkiJbRTXlmVLsjTSzLzbxUiKNFYLJdKih7OYN3fu4c59574ZfGkZ1G6I4I12oFOiaDuFADrB9qMjovg61h3s8wtDANR2dki0FYlR53+NgkRwDRLMUCQ8Eh4JJsHNmczgWlTti7YW9RUdRolhMyoMP9Ovy49WGDajxHBq0aCoEKgTIBJwQUWQcXyqEDFzYBvk1Z73BGxQDlyImMbxqSLIBZEAQI06QZ8y4IKiqdQbX8yfmJ/fMc0dVkVmh8ghKjLvsNoxzbdv3Tr17TfRVMoFcUAiYH4CADAhs7qaWVvvTybfmpvLGmaWOcecY84yZw3znRs3hiYmttbWMqurTM8T62gS9cdWAuWtzSvnz68/fjxw9Oibn3+WMYwNpTaUyhjGqYWFA2Njqw8ffvTubHlrU7YadjkbidYdJiD8CyZ02fbNn++8Oj3dn0j0TB67t7xc0LTTX10fHht79uTPj8+ceb1QHJJ6l5AhCFlLrPK7wXjjhClmj6jIKuupJ67zW3fkk6tXe+PxtUePiOiV0VFUKlfOnZvO7yU0vUcKC0L6c9kAOdvV3TwMAFUvNEArlZaWl6dSqb7hYSsW+2t9/dOLF6fyhcO63iOlJaADUvhdbRDZfxQKQIcIC4QFYlImHDefy9m2bdt2IZ9POG5MSj+q//Nx3AKKyCEqMynLmrl8KTYwsJlOb6bT0f7+mcuXlGWVmRwiRYFtr0K+1x1t/BQws0tUYt721LYRHrlwwRoczG1tXZ+b+/Xu3WOTk1Zvb3RsfGPlvnTcECABUbX/cxF5Ohqt94KIFahMvKtUNhw+cPas3te7t71989q1iXxhqFK5c/9ecmJCj8WsZDL7x++654YENEBUS67qyPcbREGkQDZz3ghHPvyAYlF7d/f7hYXX9vYOh/R+TfaWyz+urIyOj4uuLjOZdB48MD0vJKD5O9y423XUCzYSCdc0nXx+aXHxZKk0Eg7HdT2u6yPh8MlSaWlx0cnnXdM0Egkm8rOa8MPBg3V/+Q3dUyrjeT8dOpRLp0+USi9r2ktSGgAR2cw7nrfuur+YZjQen3n6tE/KiBAaERqsituJRH1BRB5zmbmoVFEpjygMRIQwAA0gIpfZZt5TqswsiSwhLCHCgGw2P24fOdK4ZmaPyGV2mf1PmO7vLxERKSJF5DArZiLSAA2QzWUSkQj8XQhAIwoBfhUGoBNpNUtrgE5k1KIhQNvnJ7T8lwIgGxio4t+jPlqIvjg6IxpoR1v4P6o0MGBtQWdeP3ijHeiI6N8leJwIL8yJGgAAAABJRU5ErkJggg==";
const TB_MAX = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAoCAYAAADt5povAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADr8AAA6/ATgFUyQAAAAYdEVYdFNvZnR3YXJlAFBhaW50Lk5FVCA1LjEuN4vW9zkAAAC2ZVhJZklJKgAIAAAABQAaAQUAAQAAAEoAAAAbAQUAAQAAAFIAAAAoAQMAAQAAAAIAAAAxAQIAEAAAAFoAAABphwQAAQAAAGoAAAAAAAAAjXYBAOgDAACNdgEA6AMAAFBhaW50Lk5FVCA1LjEuNwADAACQBwAEAAAAMDIzMAGgAwABAAAAAQAAAAWgBAABAAAAlAAAAAAAAAACAAEAAgAEAAAAUjk4AAIABwAEAAAAMDEwMAAAAABFnbX2F+hlrAAAAgVJREFUWEftlb9uE0EQxn+bOMZQAI6RwEGksKkokEWbt4jEC/gRUtLkBRBv4C4dUt6CHiGhNDkaFKCIFSBKfHZydzTfms1m7i6ICnGf9Om849n5dmb2DzRo0OC/g4sNBrxPnW8RfU1UBXHAqriicZl/IeZAJprCZQEcsAZ0gDv6rlX4F8AFkALn+l5YomUBWhJ6ADwCesBtZWohB2bAFPgGHEv4Mna0BB3QBrrAYDqdvosdqtDr9baAT8AJsIizLFvxisq4nqYpdZzP50sC65prxrYy9GIbwChJkrcAw+HwUCsOe+N73U6S5KlzjsFg8BJ4D3xRL/M4uAW/I53PAtgDXgO7wCtxV7a9NE2ZzWZX5sZBqRD0yAPBI+AQOAA+igeyHQUlvZJRjDrBZZ+AU22E44gnwGngV4k6wSIIlGubWwwrce3shagTDHvY0nHpALfEjmytwM/sncefCHaBh0AfeCz2Zev+reCyLEGgTeAZMAJeiCPZNo0emqW1VuPPYR94PplM9sM/nbOm/MZ4PN4GPgBfb3oO/a2/AM7yPCdklmWVBM40N7eytJbrb4+7wBPgjS7ym7wW58AO8Bn4ab0YZQFWVdb7einuVd2PyiYFfujF+K5xFjuWCTqJ+mPQ1rjMv1DwhYQWZY9wWQCC+9ALVfmi4F7Y/74GVxSmvUGDBg3+YfwC5d8V63WF/mEAAAAASUVORK5CYII=";
const TB_MAX_H = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAoCAIAAABihA14AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADr8AAA6/ATgFUyQAAAAYdEVYdFNvZnR3YXJlAFBhaW50Lk5FVCA1LjEuN4vW9zkAAAC2ZVhJZklJKgAIAAAABQAaAQUAAQAAAEoAAAAbAQUAAQAAAFIAAAAoAQMAAQAAAAIAAAAxAQIAEAAAAFoAAABphwQAAQAAAGoAAAAAAAAAjXYBAOgDAACNdgEA6AMAAFBhaW50Lk5FVCA1LjEuNwADAACQBwAEAAAAMDIzMAGgAwABAAAAAQAAAAWgBAABAAAAlAAAAAAAAAACAAEAAgAEAAAAUjk4AAIABwAEAAAAMDEwMAAAAABFnbX2F+hlrAAAAgNJREFUSEvtlE2u2jAQgP0TEyKlQuIp6jLLbEKOwQ7Emh3nYMupOAf3SIhQ4kls0sUUyzEubfVCpUrv28XOfB7P2KaHw4FMDXMHpuBLOj3vkQ5v4N9K73+AG/OAr1YrZ8jEaK1HjjHmf0LIKB6ldo1RqrXu+77ruq7reh+4nh1oQ/f7vf2NRgBo2xYAtNaYiw2llHMehmEURWEYcs4ZG52ikRTT7Lrudrudz2f7Py/r9TqO49lsxhijlJpxt1H3+10pBQC4dy+mCACglHrumCs1NZVSSik/Pj6SJPlukSTJcrls21ZKiZV1471SBKVpmmZZlud5URRFUeR5nmVZmqZSyrZt3ZgHfikhBKVRFMVx/M0ijuMoigAAAJ4PE+KXmkyDIBBCzCyEEEEQ4Kwb8+A3UtNQSqnd309J8fIoCxz5aylWCsPwFjgAgJF6y+qR2o1qmqau66qqyrIsy7Kqqrqum6bBWa9xGAa62+1MpYZhwDt6vV6Px6MZt6tpczqdFosF3tRXN8pcbftB0r/AuBwJ3W63ZgUc6vteSnm5XF48RYwxznme5/P5XAjhnI2R1FQA3z2llNbanjVwzoMgwGPr7J0QQjebjf2NyZqNP797CKWUPXDS9NfU7E68xH5GHYkrNV5c36TjYGfnxg8Ds7s8FZ5MP897pD8bNilf0un5f6Q/ADGu0WzUX5otAAAAAElFTkSuQmCC";
const TB_MAX_A = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAoCAIAAABihA14AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADr8AAA6/ATgFUyQAAAAYdEVYdFNvZnR3YXJlAFBhaW50Lk5FVCA1LjEuN4vW9zkAAAC2ZVhJZklJKgAIAAAABQAaAQUAAQAAAEoAAAAbAQUAAQAAAFIAAAAoAQMAAQAAAAIAAAAxAQIAEAAAAFoAAABphwQAAQAAAGoAAAAAAAAAjXYBAOgDAACNdgEA6AMAAFBhaW50Lk5FVCA1LjEuNwADAACQBwAEAAAAMDIzMAGgAwABAAAAAQAAAAWgBAABAAAAlAAAAAAAAAACAAEAAgAEAAAAUjk4AAIABwAEAAAAMDEwMAAAAABFnbX2F+hlrAAAAflJREFUSEvllD2OwjAQhTP2hChaqNNFSipqKhpQOoSgRqLjZnQUnIJjcA+I8rN22GLkkXHM7kpLqv2KSPF4np/HHsNsNgvejXAH3sEwojAA/1wU5vO5W+c/M4jTYURd64bHL3BzDB6nHHM1nuFpbj6ATNOUwyzUdZ3+lq7rSJdM2FaCIIDFYmH/Px4PrfWngZNtAEAIERqklK7ocrnkH7KplKqq6nw+2/O87Ha7OI4RkXbN425N2Wz9msagteYiPFEUBa9A1Wya5n6/H4/HIAiKouCZ9tFdLhcAOBwO4/E4iiIhxHdOGTKVJEmaplmW5Xme53mWZWmaJklS13VVVW6O4eU9JdEoiuI4/rCI4ziKItq+m2P4wSkihmE4sgjDEBEp6uYYxCsoTQghe9hRP+4qpt6UxifjQFGa6eb/WFOlVNu2fIeapmnbVilli/bxOCWzlFbXdVmWN4uyLDnktQkAsFqteAW+p7fbbb/f87jThczpdJpMJr+6p0IIROws3OfEgIjeU4H1es0r0CFQ71+vV+pC74MCAFLK6XTq7X3YbDZ2AjU+nY9SSmttRxkpJSKORiNE9LxSfVGCHk0asSdwiekK846fJmy3W/ufVexvH/tt7h+j557SytQabjMZ7MZx872if2cYUa70GxnGqTvwDv779t2Bd/AFs879AfbPKbwAAAAASUVORK5CYII=";
const TB_MIN = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAoCAYAAADt5povAAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADr8AAA6/ATgFUyQAAAAYdEVYdFNvZnR3YXJlAFBhaW50Lk5FVCA1LjEuN4vW9zkAAAC2ZVhJZklJKgAIAAAABQAaAQUAAQAAAEoAAAAbAQUAAQAAAFIAAAAoAQMAAQAAAAIAAAAxAQIAEAAAAFoAAABphwQAAQAAAGoAAAAAAAAAjXYBAOgDAACNdgEA6AMAAFBhaW50Lk5FVCA1LjEuNwADAACQBwAEAAAAMDIzMAGgAwABAAAAAQAAAAWgBAABAAAAlAAAAAAAAAACAAEAAgAEAAAAUjk4AAIABwAEAAAAMDEwMAAAAABFnbX2F+hlrAAAAVVJREFUWEftk0FKw0AUhr+JSQQ7VTeCC7GX8A49QI/jwrrwOD1A7+AlKi4EN2pTwSTOuHmxr2k6tWARYT54MC955CPD/yASiUQi/w7jvV82xqy83AdJ+8G+icJfZ5fQBF8Cyw8F2CY0Uok6d+GlnDp3EhI2olxVW6xFpapGvEZImACHwDFwCvSlP9BDwCfwAcyBF+BNeteagy3CFLDA+XQ6vSmKoldVVe6cWwlakiQuy7LSWrsYDoe3wBNQALWea9gkNEAGnACXs9ns/nsowGAwuAIegFeg6rrWkDAV4cVkMhkXRdEvyzL33ifeeyPz3hjj8jwvrbXz0Wg0Bh5FWO8iRIRHwBlwLeesY3ed/M07cAc8y3mnK0UltCfB6amkapqELiQwC5XUNUJCJJGpiFKVUL0WSFJrEdXSd7JNSGv3OgfUPjY7uZGfCDWbBtbCEYlEIn/HF8JdiBacW9+aAAAAAElFTkSuQmCC";
const TB_MIN_H = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAoCAIAAABihA14AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADr8AAA6/ATgFUyQAAAAYdEVYdFNvZnR3YXJlAFBhaW50Lk5FVCA1LjEuN4vW9zkAAAC2ZVhJZklJKgAIAAAABQAaAQUAAQAAAEoAAAAbAQUAAQAAAFIAAAAoAQMAAQAAAAIAAAAxAQIAEAAAAFoAAABphwQAAQAAAGoAAAAAAAAAjXYBAOgDAACNdgEA6AMAAFBhaW50Lk5FVCA1LjEuNwADAACQBwAEAAAAMDIzMAGgAwABAAAAAQAAAAWgBAABAAAAlAAAAAAAAAACAAEAAgAEAAAAUjk4AAIABwAEAAAAMDEwMAAAAABFnbX2F+hlrAAAAVFJREFUSEvtlV2OgyAQgIHBai9i0rM0afUAmng1e4ZephdplQH2YSJhR9x9WMymSb8nGJgvw5/KYRhEbhQP5OAjzc8+Ur8DbyR1O7BPpTyQg8+Vys9/SPkNXODzvpOWUqa1lssWwhDP9N57D6fTiV0I770QgjIRERHjBulojpSSGoy01DlnjJki5gVjDCI650gqpWTpQgjZti0LOecQcZqmvu+ttbSiMEoiABjHsSxLrbVS/AXJpmniPimMMc/n836/x0OM8/l8PB6LoljXK6/Xa9wP0tfr1XUd7WDYaEpWSgHA7XarqiotvVwucT8c0TzPj8fjh+XXdX04HAAgsfy1lA7KWmuMCZXGUKVFUZBxfVZQ1zULBQAAAPQGSqmkcfMrRcukirhM67hAnun95osKm5gsJAR5zsLv/yiesf1BCGxW+hf2kfINy8FHmp/3kX4BEVz4dOsLqUMAAAAASUVORK5CYII=";
const TB_MIN_A = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABwAAAAoCAIAAABihA14AAAAAXNSR0IArs4c6QAAAARnQU1BAACxjwv8YQUAAAAJcEhZcwAADr8AAA6/ATgFUyQAAAAYdEVYdFNvZnR3YXJlAFBhaW50Lk5FVCA1LjEuN4vW9zkAAAC2ZVhJZklJKgAIAAAABQAaAQUAAQAAAEoAAAAbAQUAAQAAAFIAAAAoAQMAAQAAAAIAAAAxAQIAEAAAAFoAAABphwQAAQAAAGoAAAAAAAAAjXYBAOgDAACNdgEA6AMAAFBhaW50Lk5FVCA1LjEuNwADAACQBwAEAAAAMDIzMAGgAwABAAAAAQAAAAWgBAABAAAAlAAAAAAAAAACAAEAAgAEAAAAUjk4AAIABwAEAAAAMDEwMAAAAABFnbX2F+hlrAAAAVNJREFUSEvlk8uNgzAQhgN+COqgA040wMOiFOqhFg7UQh0gbOwcZmM5g9lIG/uw4juFsf3lHw8kZVk+QpPiQgjiSJMI3FyaVFWF7/lroiSNI8XRQ/CPkkYBRw/B3aV4ciH4kBRvf4H3vYNfBgDWfjlsl/BJAG9/HTDGaK2P41AnjuPQWhtjrv6YFEWBe3s8tNZKKSnlvu/yHfAaY1wdOp40TYNKEHDfdyGElNIYAwoALIyxaZo454SQNMXTTtq2dZ9BoZRa13UcR3cJMQxDnueU0nPYpOs699lKt22r6xpuECUlhFBK53nOsswvFUK4z277y7KA8dw+IaQoisv2+75HJXfudtB2FV4jCAtGz6DOUuuFjGC043aH7jVeflE2C6WUMcYY45xzzuE31G3MM/g6LD/LvmPuJ+flUmrBymuX5bP0D3i6+544SXEhBHdvHxdC8ARhA8zvO8X12wAAAABJRU5ErkJggg==";

type Rgb = [number, number, number];
const rgb = (hex: string, fb = "25366a"): Rgb => {
    const h = /^#?([\da-f]{6})$/i.exec(String(hex).trim())?.[1] ?? fb;
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)) as Rgb;
};
const mix = (c: Rgb, to: Rgb, t: number): Rgb => c.map((v, i) => Math.round(v + (to[i] - v) * t)) as Rgb;
const hex = (c: Rgb) => "#" + c.map(v => v.toString(16).padStart(2, "0")).join("");
const rgba = (c: Rgb, a: number) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${a})`;
const WHITE: Rgb = [255, 255, 255], BLACK: Rgb = [0, 0, 0];
const M = (name: string) => `[class*="${name}___"]`;
const F = (flx: string) => `[data-flx="${flx}"]`;
const list = (...s: string[]) => s.join(", ");
const each = (sels: string[], suffix: string) => sels.map(s => s + suffix).join(", ");

const options = [
    { id: "accent", label: "Accent colour (brand buttons, selected server)", type: "color", default: "#25366A" },
    { id: "text", label: "Text colour", type: "color", default: "#E6E6E8" },
    { id: "mention", label: "Mention plate colour", type: "color", default: "#A97602" },
    { id: "gloss", label: "Extra gloss", type: "range", min: 0, max: 100, default: 0 },
    { id: "texture", label: "Brushed-metal texture on sidebars", type: "boolean", default: false },
    { id: "squareAvatars", label: "Rounded-square avatars", type: "boolean", default: true },
];

const presets = [
    { name: "SkeuoFlux", values: { accent: "#25366A", mention: "#A97602", gloss: 0 } },
    { name: "Graphite", values: { accent: "#3D4048", mention: "#8C7A4A" } },
    { name: "Aqua", values: { accent: "#155A96", mention: "#A97602", gloss: 40 } },
    { name: "Crimson", values: { accent: "#7A1424", mention: "#A97602" } },
];

// "linear-gradient(to top, transparent X%, TOP 100%)" over a background-color: the recipe behind every SkeuoCord surface
const grad = (stop: number, top: string, bottom: string, imp = true) =>
    `background: linear-gradient(to top, transparent ${stop}%, ${top} 100%)${imp ? " !important" : ""}; background-color: ${bottom}${imp ? " !important" : ""};`;

function css(o: Record<string, any>) {
    const A = rgb(o.accent), T = rgb(o.text, "e6e6e8"), Mn = rgb(o.mention, "a97602");
    const g = Math.max(0, Math.min(1, (Number(o.gloss) || 0) / 100));
    const sheen = g > 0 ? `linear-gradient(180deg, rgba(255,255,255,${(0.22 * g).toFixed(3)}) 0%, rgba(255,255,255,${(0.08 * g).toFixed(3)}) 49%, transparent 51%), ` : "";
    const brushed = o.texture ? "repeating-linear-gradient(90deg, rgba(255,255,255,.015) 0 1px, transparent 1px 3px), " : "";

    // His palette (dark)
    const mainTop = "hsl(210, 7.7%, 5.1%)", mainBottom = "hsl(216, 5.7%, 17.1%)";
    const listTop = "hsl(240, 3.7%, 10.6%)", listBottom = "hsl(225, 8%, 19.6%)";
    const sideTop = "hsl(223, 7.5%, 18.2%)", sideBottom = "hsl(210, 4%, 9.8%)";
    const cellTop = "hsl(220, 7.7%, 22.9%)", cellBottom = "hsl(210, 3.4%, 11.4%)";
    const headerTop = "rgb(58,58,58)", headerBottom = "rgb(0,0,0)";
    const toolTop = "rgb(88,88,88)", toolBottom = "rgb(29,29,29)";
    const popTop = "hsl(240, 2%, 10%)", popBottom = "hsl(223, 6.9%, 19.8%)";
    const line = "rgb(92,92,92)";

    // Brand colour: his hsl(225,32.7%,42%) over hsl(226,47.5%,27.6%), derived from the accent
    const bTop = hex(mix(A, WHITE, 0.2)), bBot = hex(A);
    const bTopH = hex(mix(A, WHITE, 0.3)), bBotH = hex(mix(A, WHITE, 0.1));
    const bTopA = hex(mix(A, BLACK, 0.45)), bBotA = hex(mix(A, WHITE, 0.08));
    // Mention gold: his hsla(56,37.6%,56.7%,.4) over hsla(42,97.7%,33.5%,.4)
    const mTop = mix(Mn, [186, 180, 103], 0.85);

    const btnOutline = "border: 1px solid rgba(230,230,230,0.6) !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.6) !important; border-radius: 5px !important; transition: none !important;";
    const input = `border: 1px solid rgb(104,104,104) !important; border-radius: 5px !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.6) !important; ${grad(35, "hsl(210, 8%, 9.8%)", "hsl(220, 7.6%, 23.3%)")}`;
    const popout = `${grad(40, popTop, popBottom)} border: 1px solid ${line} !important; border-radius: 5px !important; box-shadow: 0 0 3px 3px rgba(0,0,0,0.5) !important;`;
    const tooltip = `${grad(42, "rgb(77,80,86)", "rgb(65,67,72)")} border-radius: 5px !important; box-shadow: 0 0 3px 3px rgba(0,0,0,0.6), inset 0 0 0 1px ${line} !important; border: none !important;`;
    const cell = `${grad(35, cellTop, cellBottom)} border: 1px solid ${line} !important; box-shadow: 0 0 3px 3px rgba(0,0,0,0.5) !important; border-radius: 5px !important;`;
    const selHover = `${grad(20, "hsl(220, 5.8%, 30%)", "hsl(216, 4.5%, 21.8%)")} box-shadow: inset 0 0 0 1px rgb(20,20,20) !important; border-radius: 5px !important; transition: none !important;`;
    const selActive = `${grad(40, "hsl(216, 9.8%, 10%)", "hsl(220, 8.7%, 20.2%)")} box-shadow: inset 0 0 0 1px rgb(14,14,14) !important;`;
    const selSelected = `${grad(20, "hsl(220, 4.7%, 37.8%)", "hsl(216, 3.3%, 29.6%)")} box-shadow: inset 0 0 0 1px rgb(14,14,14) !important; border-radius: 5px !important; color: #fff !important;`;
    const tab = `${grad(8, "hsl(220, 5.7%, 30.8%)", "hsl(220, 8.1%, 7.3%)")} box-shadow: inset 0 0 0 1px rgb(114,114,114), inset 0 0 0 2px rgba(0,0,0,0.6) !important; border-radius: 5px !important; color: #fff !important; transition: none !important;`;
    const tabHover = `${grad(8, "hsl(220, 4.6%, 38.6%)", "hsl(220, 3.9%, 15.1%)")} box-shadow: inset 0 0 0 1px rgb(124,124,124), inset 0 0 0 2px rgba(0,0,0,0.6) !important; border-radius: 5px !important; color: #fff !important;`;
    const optBar = `${grad(42, "rgb(77,80,86)", "rgb(65,67,72)")} border-radius: 5px !important; box-shadow: 0 0 3px 3px rgba(0,0,0,0.5), inset 0 0 0 1px ${line} !important; transition: none !important;`;
    const optHover = `${grad(42, "rgb(107,110,116)", "rgb(95,97,102)")} box-shadow: inset 0 0 0 1px rgb(124,124,124) !important; border-radius: 5px !important;`;
    const redPill = `${grad(22, "rgb(217,79,77)", "rgb(158,58,56)")} border: 1px solid rgba(230,230,230,0.6) !important; box-shadow: 0 0 2px 2px rgba(0,0,0,0.5) !important; color: #fff !important;`;
    // Buttons (his Button Code): [top, bottom] for normal / hover / pressed
    type Trio = [[string, string], [string, string], [string, string]];
    const brand: Trio = [[bTop, bBot], [bTopH, bBotH], [bTopA, bBotA]];
    const grey: Trio = [["hsl(220, 3.7%, 47.3%)", "hsl(210, 1.6%, 23.9%)"], ["hsl(220, 3.9%, 55.1%)", "hsl(210, 1.2%, 31.8%)"], ["hsl(210, 2.4%, 16.1%)", "hsl(220, 4.5%, 39.4%)"]];
    const red: Trio = [["hsl(0, 61.2%, 52.5%)", "hsl(0, 72.2%, 38%)"], ["hsl(0, 73.3%, 60.4%)", "hsl(0, 59.8%, 45.9%)"], ["hsl(0, 90.9%, 30.2%)", "hsl(0, 67.9%, 42.7%)"]];
    const white: Trio = [["hsl(30, 3.2%, 87.8%)", "hsl(40, 5%, 64.5%)"], ["hsl(30, 9.1%, 95.7%)", "hsl(40, 6.4%, 72.4%)"], ["hsl(40, 4.1%, 56.7%)", "hsl(30, 2%, 80%)"]];
    const dark: Trio = [["hsl(220, 6.5%, 27.3%)", "hsl(210, 9.1%, 4.3%)"], ["hsl(220, 5%, 35.1%)", "hsl(210, 3.2%, 12.2%)"], ["hsl(0, 0%, 0%)", "hsl(220, 9.1%, 19.4%)"]];
    const button = (sel: string[], t: Trio, color = "#fff", stop = 10) => `
${list(...sel)} { background: ${sheen}linear-gradient(to top, transparent ${stop}%, ${t[0][0]} 100%) !important; background-color: ${t[0][1]} !important; color: ${color} !important; ${btnOutline} }
${each(sel, ":hover:not(:disabled)")} { background: ${sheen}linear-gradient(to top, transparent ${stop}%, ${t[1][0]} 100%) !important; background-color: ${t[1][1]} !important; border-color: rgba(230,230,230,0.8) !important; }
${each(sel, ":active:not(:disabled)")}, ${each(sel, ":disabled")} { background: linear-gradient(to top, transparent ${stop}%, ${t[2][0]} 100%) !important; background-color: ${t[2][1]} !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.4) !important; }`;

    const B = M("Button.module__button");
    const sidebars = [M("ChannelListContent.module__navigationContainer"), M("DirectMessageList.module__dmChannelList"), M("DirectMessageLayout.module__dmListColumn")];
    const iconBtns = [M("ChannelHeader.module__iconButton"), M("TextareaButton.module__button"), M("ChannelReplyBar.module__closeButton"), M("PickerSearchInput.module__addonButton")];
    const inputs = [M("FormInput.module__input"), M("FormCombobox.module__inputGroup"), M("SettingsSearch.module__inputContainer"), M("PickerSearchInput.module__searchInputContainer"),
        M("MessageSearchBar.module__inputContainer"), M("MemberListStyles.module__searchInput"), M("KeybindRecorder.module__recorderBox"), M("Pagination.module__pageInput"), M("UserProfileModal.module__noteTextarea")];
    const popouts = [M("PopoverPopout.module__popout"), M("ContextMenu.module__contextMenu"), M("Autocomplete.module__container"), M("ExpressionPickerPopout.module__container"),
        M("UserProfilePopout.module__profilePopoutCard"), M("MessageSearchBar.module__popoutInner"), M("FormCombobox.module__popup"), M("InboxPopout.module__container"),
        M("ChannelPinsPopout.module__container"), M("UserAreaPopout.module__container"), M("Modal.module__surface"), M("SettingsModalLayout.module__container")];
    const rows = [M("ChannelItem.module__channelItemCore"), M("DirectMessageList.module__dmItem"), M("DirectMessageList.module__clickableItem"), M("MemberListItem.module__button"),
        M("SettingsModalLayout.module__sidebarItem"), M("ContextMenu.module__item"), M("AutocompleteItem.module__container"), M("FormCombobox.module__item"), M("MessageSearchBar.module__option")];
    const selected = [M("ChannelItem.module__channelItemCoreSelected"), M("ChannelItem.module__channelItemSelected"), M("DirectMessageList.module__dmItemSelected"),
        M("DirectMessageList.module__clickableItemSelected"), M("SettingsModalLayout.module__sidebarItemSelected"), M("AutocompleteItem.module__selected"),
        M("FormCombobox.module__itemHighlighted"), M("MessageSearchBar.module__optionActive"), M("ContextMenu.module__item") + "[data-highlighted]"];
    const tabs = [M("Tabs.module__tab"), M("SegmentedTabs.module__tab"), M("ExpressionPickerPopout.module__tab")];
    const tabsOn = [M("Tabs.module__selected"), M("SegmentedTabs.module__tabActive"), M("ExpressionPickerPopout.module__tabActive")];
    // Icons with a picture only get the frame and shape: a background rule would wipe the picture itself
    const pictureIcons = [M("GuildsLayout.module__guildIcon")];
    const guildIcons = [M("GuildsLayout.module__guildIconNoImage"), M("GuildsLayout.module__fluxerButton"), M("GuildsLayout.module__createGuildButton"), M("GuildFolderItem.module__folderHeaderButton")];

    return `
/* ---------- Variables ---------- */
:root, .theme-dark, html, body {
    --brand-primary: ${hex(mix(A, WHITE, 0.25))} !important;
    --text-primary: ${hex(T)} !important; --text-chat: ${hex(T)} !important; --text-primary-muted: ${hex(mix(T, BLACK, 0.15))} !important;
    --text-secondary: ${hex(mix(T, BLACK, 0.2))} !important; --text-tertiary: ${hex(mix(T, BLACK, 0.38))} !important;
    --text-link: #009CEC !important;
    --background-primary: ${mainBottom} !important;
    --background-secondary: ${listBottom} !important;
    --background-secondary-alt: ${cellBottom} !important;
    --background-secondary-lighter: ${cellTop} !important;
    --background-tertiary: ${sideBottom} !important;
    --background-modifier-hover: rgba(255,255,255,.05) !important;
    --background-modifier-selected: rgba(255,255,255,.1) !important;
    --background-modifier-accent: ${line} !important;
    --form-surface-background: hsl(220, 7.6%, 23.3%) !important;
    --composer-surface-color: hsl(220, 7.6%, 23.3%) !important;
}

/* ---------- Text shadows (--dark_shadows / --button_shadows) ---------- */
#root * { text-shadow: 0 0 5px rgba(0,0,0,0.6); }
#root input, #root textarea, #root [contenteditable="true"] { text-shadow: none; }
${B} * { text-shadow: 0 0 5px rgba(0,0,0,0.5) !important; }

/* ---------- App backgrounds ---------- */
html, body, #root, ${F("app.app.app-wrapper")}, ${F("app.app.app-wrapper.app-container")}, ${F("app.app-layout.app-layout")}, ${F("app.guilds-layout.guilds-layout")},
${M("GuildsLayout.module__guildListScrollContainer")}, ${M("GuildsLayout.module__guildListScrollerWrapper")} {
    ${grad(30, mainTop, mainBottom)} }
${M("GuildsLayout.module__contentContainer")}, ${M("GuildsLayout.module__contentInner")}, ${M("GuildLayout.module__guildLayoutContent")}, ${M("GuildLayout.module__guildMainContent")},
${M("DirectMessageLayout.module__contentColumn")}, ${M("DirectMessageLayout.module__contentInner")} { background: transparent !important; }
${M("OutlineFrame.module__frame")}, ${M("GuildsLayout.module__outlineFrame")} { background: transparent !important; box-shadow: none !important; }
${M("ChannelChatLayout.module__messagesArea")}, ${M("ChannelChatLayout.module__container")} { ${grad(30, mainTop, mainBottom)} }

/* Channel / DM column (his listbg, "channel sidebar background") */
${list(...sidebars)} {
    background: ${brushed}linear-gradient(to top, transparent 40%, ${listTop} 100%) !important; background-color: ${listBottom} !important;
    border-left: 1px solid ${line}; border-top: 1px solid ${line}; }
${M("ChannelListContent.module__channelListScrollerWrapper")}, ${M("ChannelListContent.module__channelListScroller")}, ${M("DirectMessageList.module__desktopScroller")} { background: transparent !important; }

/* Member column (270deg listbg, left border) */
${M("MemberListContainer.module__memberListContainer")} {
    background: ${brushed}linear-gradient(270deg, transparent 72%, ${listTop} 100%) !important; background-color: ${listBottom} !important; border-left: 1px solid ${line} !important; }
${M("MemberListContainer.module__memberListScroller")} { background: transparent !important; }

/* ---------- Titlebar ---------- */
${F("app.app.app-wrapper.native-titlebar")} { ${grad(30, "rgb(41,43,46)", "rgb(18,19,21)")} box-shadow: inset 0 0 0 1px ${line} !important; }
${F("app.native-titlebar.control-button.minimize")}, ${F("app.native-titlebar.control-button.toggle-maximize")}, ${F("app.native-titlebar.control-button.close")} {
    border-left: 1px solid ${line} !important; border-top: 1px solid ${line} !important; border-bottom: 1px solid ${line} !important; background-position: center !important; background-repeat: no-repeat !important; }
${F("app.native-titlebar.control-button.minimize")} > *, ${F("app.native-titlebar.control-button.toggle-maximize")} > *, ${F("app.native-titlebar.control-button.close")} > * { opacity: 0 !important; }
${F("app.native-titlebar.control-button.close")} { background: url(${TB_CLOSE}) center no-repeat !important; border-right: none !important; }
${F("app.native-titlebar.control-button.close")}:hover { background: url(${TB_CLOSE_H}) center !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.6) !important; }
${F("app.native-titlebar.control-button.close")}:active { background: url(${TB_CLOSE_A}) center !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.4) !important; }
${F("app.native-titlebar.control-button.toggle-maximize")} { background: url(${TB_MAX}) center no-repeat !important; }
${F("app.native-titlebar.control-button.toggle-maximize")}:hover { background: url(${TB_MAX_H}) center !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.6) !important; }
${F("app.native-titlebar.control-button.toggle-maximize")}:active { background: url(${TB_MAX_A}) center !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.4) !important; }
${F("app.native-titlebar.control-button.minimize")} { background: url(${TB_MIN}) center no-repeat !important; }
${F("app.native-titlebar.control-button.minimize")}:hover { background: url(${TB_MIN_H}) center !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.6) !important; }
${F("app.native-titlebar.control-button.minimize")}:active { background: url(${TB_MIN_A}) center !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.4) !important; }

/* ---------- Headers & toolbars ---------- */
/* Server name header ("server toolbar"): header gradient */
${M("GuildHeader.module__headerContainer")}:not(${M("GuildHeader.module__headerContainerBanner")}), ${M("DirectMessageList.module__dmListHeader")}, ${M("ActiveNowSidebar.module__header")} {
    ${grad(14, headerTop, headerBottom)} border-bottom: 1px solid ${line} !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.4), 0 0 5px 5px rgba(0,0,0,0.4) !important; }
${M("GuildHeader.module__headerGlass")} { background: transparent !important; }
/* Channel toolbar */
${M("ChannelHeader.module__headerWrapper")} {
    ${grad(5, toolTop, toolBottom)} border-bottom: 1px solid ${line} !important; box-shadow: inset 0 0 0 1px rgba(6,6,6,0.5), 0 0 5px 5px rgba(0,0,0,0.4) !important; }
${M("ChannelHeader.module__headerContainer")} { background: transparent !important; }
/* User panel at the bottom left */
${F("app.guilds-layout.user-area-wrapper")}, ${M("UserArea.module__userAreaContainer")}, ${M("VoiceConnectionStatus.module__voiceConnectionContainer")} {
    ${grad(14, headerTop, headerBottom)} border-top: 1px solid ${line} !important; }
${M("UserArea.module__userAreaInnerWrapper")} { background: transparent !important; }
/* Popout / modal header & footer */
${M("Modal.module__header")}, ${M("ChannelPinsPopout.module__header")}{
    ${grad(10, headerTop, headerBottom)} border-bottom: 1px solid ${line} !important; box-shadow: 0 0 3px 3px rgba(0,0,0,0.4), inset 0 0 0 1px rgba(0,0,0,0.6) !important; border-radius: 4px 4px 0 0 !important; }
${M("Modal.module__footer")} { ${grad(10, toolTop, toolBottom)} border-top: 1px solid ${line} !important; border-radius: 0 0 5px 5px !important; }

/* ---------- Message composer ---------- */
${M("ChannelChatLayout.module__textareaArea")} { ${grad(30, headerTop, headerBottom)} border-top: 1px solid rgb(114,114,114) !important; }
${M("InputWrapper.module__box")}{ ${input} }
${M("InputWrapper.module__composerRoot")}, ${M("InputWrapper.module__barInner")}, ${M("TextareaInput.module__textareaOuter")}, ${M("TextareaInput.module__mainWrapperDense")} { background: transparent !important; }
${M("TypingUsers.module__typing")}, ${M("TypingUsers.module__composerStatus")}, ${M("InputWrapper.module__statusRail")} { background: transparent !important; }
${M("ChannelAttachmentArea.module__upload")} { ${cell} }

/* ---------- Text inputs ---------- */
${list(...inputs)} { ${input} color: #fff !important; }
${M("FormInput.module__inputGroup")} ${M("FormInput.module__input")} { border-radius: 5px !important; }

/* ---------- Scrollbars ---------- */
::-webkit-scrollbar { width: 10px; background-color: rgba(20,20,20,0.6); box-shadow: inset 0 0 2px 2px rgba(0,0,0,0.4); border-left: 1px solid ${line}; }
::-webkit-scrollbar-thumb { border: none; background-color: rgba(200,200,200,0.5) !important; box-shadow: inset 0 0 4px 2px rgba(0,0,0,0.4); border-radius: 99px; }
::-webkit-scrollbar-thumb:hover { background-color: rgba(200,200,200,0.7) !important; }
::-webkit-scrollbar-thumb:active { background-color: rgba(175,175,175,0.5) !important; }
${M("ScrollerTrack.module__track")}${M("ScrollerTrack.module__vertical")} { background-color: rgba(20,20,20,0.6) !important; box-shadow: inset 0 0 2px 2px rgba(0,0,0,0.4) !important; border-left: 1px solid ${line}; }
${M("ScrollerTrack.module__thumb")} { background-color: rgba(200,200,200,0.5) !important; box-shadow: inset 0 0 4px 2px rgba(0,0,0,0.4) !important; border-radius: 99px !important; }
${M("ScrollerTrack.module__thumb")}:hover { background-color: rgba(200,200,200,0.7) !important; }

/* ---------- Server column ---------- */
${list(...guildIcons)} {
    background: linear-gradient(to top, transparent 5%, rgb(36,36,38) 100%) !important; background-color: rgb(67,69,74) !important; color: #fff !important;
    border-radius: 50%; box-shadow: inset 0 0 0 1px rgba(230,230,230,0.8), inset 0 0 0 2px rgba(0,0,0,0.6) !important; transition: background .2s ease-out, border-radius .2s ease-out !important; }
${each(guildIcons, ":hover")}, ${M("GuildsLayout.module__guildIconNoImage")}${M("GuildsLayout.module__guildIconSelected")}, ${M("GuildsLayout.module__fluxerButtonIconSelected")} {
    border-radius: 5px !important; background: linear-gradient(to top, transparent 5%, ${hex(mix(A, BLACK, 0.55))} 100%) !important; background-color: ${hex(mix(A, WHITE, 0.3))} !important; }
${each(guildIcons, ":active")} { border-radius: 5px !important; background: linear-gradient(to top, transparent 5%, ${hex(mix(A, BLACK, 0.85))} 100%) !important; background-color: ${hex(mix(A, WHITE, 0.15))} !important; margin-top: 1px; }
${list(...pictureIcons)} { box-shadow: inset 0 0 0 1px rgba(230,230,230,0.8), inset 0 0 0 2px rgba(0,0,0,0.6), 0 0 4px rgba(0,0,0,.5) !important; transition: border-radius .2s ease-out !important; }
${each(pictureIcons, ":hover")} { border-radius: 5px !important; }
${M("GuildsLayout.module__guildIconSelected")} { border-radius: 5px !important; }
${M("GuildsLayout.module__guildIcon")} img, ${M("GuildsLayout.module__guildIcon")}:has(img) { transition: border-radius .2s ease-out !important; }
${M("GuildsLayout.module__guildIcon")}:hover img, ${M("GuildsLayout.module__guildIconSelected")} img { border-radius: 5px !important; }
${M("GuildsLayout.module__guildDivider")} { background: ${line} !important; box-shadow: 0 1px 0 #000; }
${M("GuildsLayout.module__guildIndicatorBar")} { background: #fff !important; box-shadow: 0 0 3px rgba(0,0,0,.8); }
${M("GuildFolderItem.module__expandedFolderBackground")}, ${M("GuildFolderItem.module__collapsedFolderBackground")} { ${grad(10, "rgb(36,36,38)", "rgb(67,69,74)")} border-radius: 5px !important; box-shadow: inset 0 0 0 1px rgb(114,114,114), inset 0 0 0 2px rgba(0,0,0,0.6) !important; }

/* ---------- Unread / mention badges ---------- */
${M("MentionBadge.module__badge")}, ${M("GuildsLayout.module__guildBadge")}, ${M("GuildFolderItem.module__folderBadge")}, ${M("ChannelMessages.module__newMessagesBarBanner")} { ${redPill} border-radius: 5px !important; }
${M("ChannelMessages.module__newMessagesBar")}, ${M("ChannelMessages.module__jumpToPresentBar")} { background: rgb(142,64,68) !important; box-shadow: 0 0 0 1px rgb(142,64,68) !important; border-radius: 2px !important; color: #fff !important; }

/* ---------- Selection (channels, DMs, members, settings sidebar, menus, autocomplete) ---------- */
${list(...rows)} { transition: none !important; }
${each(rows, ":hover")} { ${selHover} }
${each(rows, ":active")} { ${selActive} }
${list(...selected)}, ${each(selected, ":hover")} { ${selSelected} }
${M("ChannelItemSurface.module__channelItemSurface")} { background: transparent !important; }
${M("ContextMenu.module__danger")}:hover { ${grad(10, red[0][0], red[0][1])} color: #fff !important; }
${M("ContextMenu.module__separator")} { background: ${line} !important; box-shadow: 0 1px 0 #000; }

/* ---------- Tabs ---------- */
${each(tabs, ":hover")} { ${tabHover} opacity: .8 !important; }
${list(...tabsOn)}, ${each(tabsOn, ":hover")} { ${tab} opacity: 1 !important; }
${M("SegmentedTabs.module__tabBackground")} { display: none !important; }

/* ---------- Buttons (his Button Code: outline + gradient per colour) ---------- */
${button([`${B}${M("Button.module__primary")}`], brand)}
${button([`${B}${M("Button.module__secondary")}`, M("Pagination.module__pageButton"), M("Pagination.module__ellipsisButton"), M("MessageReactions.module__reactionPickerButton")], grey)}
${button([`${B}${M("Button.module__danger")}`, M("Message.module__failedRetryButton")], red)}
${button([`${B}${M("Button.module__inverted")}`], white, "#000")}
${button([`${B}${M("Button.module__invertedOutline")}`, `${B}${M("Button.module__ghost")}:not(${M("Button.module__square")})`], dark, "#fff", 15)}
${M("Pagination.module__pageButtonActive")} { background: linear-gradient(to top, transparent 10%, ${bTop} 100%) !important; background-color: ${bBot} !important; }
${B}${M("Button.module__recording")} { ${grad(10, red[0][0], red[0][1])} }
${B}${M("Button.module__inverted")} * { text-shadow: 0 0 5px rgba(0,0,0,0.4) !important; }
/* Panel buttons (mute / deafen / settings) and other square icon buttons */
${M("UserArea.module__controlButton")}, ${M("VoiceConnectionStatus.module__controlButton")}, ${B}${M("Button.module__ghost")}${M("Button.module__square")} {
    background: linear-gradient(to top, transparent 15%, ${dark[0][0]} 100%) !important; background-color: ${dark[0][1]} !important;
    border: 1px solid rgba(230,230,230,0.4) !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.6) !important; border-radius: 2px !important; color: #fff !important; transition: none !important; }
${M("UserArea.module__controlButton")}:hover, ${M("VoiceConnectionStatus.module__controlButton")}:hover, ${B}${M("Button.module__ghost")}${M("Button.module__square")}:hover {
    background: linear-gradient(to top, transparent 15%, ${dark[1][0]} 100%) !important; background-color: ${dark[1][1]} !important; border-color: rgba(230,230,230,0.6) !important; }
${M("UserArea.module__controlButton")}:active, ${M("VoiceConnectionStatus.module__controlButton")}:active, ${M("UserArea.module__active")}, ${B}${M("Button.module__ghost")}${M("Button.module__square")}:active {
    background: linear-gradient(to top, transparent 15%, ${dark[2][0]} 100%) !important; background-color: ${dark[2][1]} !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.4) !important; }
${M("UserArea.module__controlsContainer")} { gap: 0 !important; }
/* Toolbar / composer icon buttons: his "message options" hover cell */
${list(...iconBtns)} { border-radius: 5px !important; transition: none !important; }
${each(iconBtns, ":hover")}, ${M("ChannelHeader.module__iconButtonSelected")}, ${M("TextareaButton.module__selected")}, ${M("PickerSearchInput.module__addonButtonActive")} { ${optHover} }
${M("VoiceConnectionStatus.module__mediaButton")}, ${M("DirectMessageList.module__dmCreateButton")} { ${grad(10, brand[0][0], brand[0][1])} ${btnOutline} color: #fff !important; }

/* ---------- Message hover toolbar ---------- */
${M("MessageActionBar.module__actionBar")} { ${optBar} border: none !important; }
${M("MessageActionBar.module__button")}:hover, ${M("MessageActionBar.module__active")} { ${optHover} }
${M("MessageActionBar.module__danger")}:hover { ${grad(10, red[1][0], red[1][1])} box-shadow: inset 0 0 0 1px rgba(230,230,230,0.3) !important; border-radius: 5px !important; }

/* ---------- Messages ---------- */
${M("Message.module__messageMentioned")} {
    background: linear-gradient(to top, transparent 20%, ${rgba(mTop, 0.4)} 100%) !important; background-color: ${rgba(Mn, 0.4)} !important;
    border: 1px solid rgba(230,230,230,0.6) !important; box-shadow: none !important; border-radius: 5px !important; margin: 2px 2px 2px 2px !important; }
${M("Message.module__messageMentioned")}:hover {
    background: linear-gradient(to top, transparent 20%, ${rgba(mix(mTop, WHITE, 0.2), 0.6)} 100%) !important; background-color: ${rgba(mix(Mn, WHITE, 0.15), 0.6)} !important; border-color: rgba(230,230,230,0.8) !important; }
${M("Message.module__messageMentioned")}::before { display: none !important; }
${M("Message.module__messageHighlight")}, ${M("Message.module__messageReplying")} {
    background: linear-gradient(to top, transparent 20%, hsl(220, 4.7%, 37.8%) 100%) !important; background-color: hsl(216, 3.3%, 29.6%) !important; border-radius: 5px !important; box-shadow: inset 0 0 0 1px rgb(14,14,14) !important; }
${M("Markup.module__mention")} { background: linear-gradient(to top, transparent 20%, ${rgba(mix(A, WHITE, 0.45), 0.5)} 100%) !important; background-color: ${rgba(mix(A, WHITE, 0.2), 0.5)} !important; border: 1px solid rgba(230,230,230,0.5); border-radius: 3px !important; color: #fff !important; }
/* Replies */
${M("Message.module__repliedMessage")} ${M("Message.module__repliedTextPreview")} { color: ${hex(mix(T, BLACK, 0.15))} !important; }
/* Quotes */
${M("Markup.module__blockquoteContainer")} { background: rgba(20,20,20,0.8) !important; border-radius: 2px !important; border: 1px solid rgba(230,230,230,0.6) !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.6) !important; margin: 3px 0 !important; padding: 4px 6px; }
${M("Markup.module__blockquoteDivider")} { background-color: rgba(230,230,230,0.6) !important; border-radius: 0 !important; }
/* Code */
${M("Markup.module__codeContainer")} pre, ${M("Markup.module__markup")} pre { background-color: ${cellTop} !important; border-radius: 5px !important; border: 1px solid rgb(100,100,100) !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.6) !important; }
${M("Markup.module__markup")} pre code { background: transparent !important; font-family: Monospace, Helvetica, sans-serif !important; line-height: 20px; }
${M("Markup.module__markup")} code${M("Markup.module__inline")}, ${M("Markup.module__inline")} { border: 1px solid rgb(100,100,100) !important; border-radius: 3px !important; padding: 2px !important; font-family: Monospace, Helvetica, sans-serif !important; background-color: ${cellTop} !important; }
${M("Markup.module__spoiler")} { border-radius: 3px !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.6) !important; }
/* Embeds, files, images */
${M("ChannelEmbed.module__embed")}, ${M("AttachmentFile.module__container")}, ${M("TextualAttachmentPreview.module__textualPreview")}{ ${cell} }
${M("AudioPlayer.module__container")}, ${M("InlineAudioPlayer.module__container")} { background: linear-gradient(to top, transparent 35%, rgba(80,80,80,0.4) 100%) !important; background-color: rgba(20,20,20,0.4) !important; border: 1px solid rgba(230,230,230,0.4) !important; box-shadow: 0 0 2px 2px rgba(0,0,0,0.4) !important; border-radius: 5px !important; }
${M("EmbedImage.module__imageWrapper")}{ box-shadow: 0 0 3px 3px rgba(0,0,0,0.4) !important; }
/* Reactions */
${M("MessageReactions.module__reactionButton")} { ${grad(8, "hsl(220, 5.7%, 30.8%)", "hsl(220, 8.1%, 7.3%)")} box-shadow: inset 0 0 0 1px rgb(114,114,114), inset 0 0 0 2px rgba(0,0,0,0.6) !important; border-radius: 5px !important; border: none !important; }
${M("MessageReactions.module__reactionMe")} { background: linear-gradient(to top, transparent 10%, ${bTop} 100%) !important; background-color: ${bBot} !important; }


/* ---------- Popouts, menus, tooltips, modals, settings ---------- */
${list(...popouts)} { ${popout} }
${M("Modal.module__root")} { background: transparent !important; box-shadow: none !important; border: none !important; }
${M("EmojiPicker.module__container")}{ background: transparent !important; }
${M("EmojiPicker.module__inspector")} { ${grad(10, headerTop, headerBottom)} border-top: 1px solid rgba(230,230,230,0.6) !important; }
${M("EmojiPicker.module__categoryList")} { background: rgba(0,0,0,.25) !important; box-shadow: inset -1px 0 0 ${line}; }
${M("ExpressionPickerPopout.module__header")}, ${M("ExpressionPickerPopout.module__nav")} { ${grad(15, toolTop, toolBottom)} box-shadow: inset 0 0 0 1px rgba(0,0,0,0.5) !important; }
${M("Tooltip.module__tooltip")}, ${M("Tooltip.module__tooltipPrimary")}, ${M("Toast.module__toast")}, ${M("SliderTooltip.module__tooltip")} { ${tooltip} }
${M("Tooltip.module__tooltipPointer")}, ${M("Tooltip.module__tooltipPointerBg")} { color: rgb(77,80,86) !important; border-top-color: rgb(77,80,86) !important; }
${M("Tooltip.module__tooltipRed")} { ${grad(10, red[0][0], red[0][1])} }
/* Profile card */
${M("ProfileCardBanner.module__bannerWrapper")} { border-bottom: 1px solid ${line}; }
${M("UserProfileModal.module__modalContainer")}, ${M("UserProfileModal.module__modalRoot")} { ${popout} }
${M("UserProfileShared.module__rolesContainer")} > * { box-shadow: inset 0 0 0 1px rgb(114,114,114), inset 0 0 0 2px rgba(0,0,0,0.6); border-radius: 3px !important; ${grad(15, toolTop, "rgb(54,54,54)")} }
/* Settings window */
${M("SettingsModalLayout.module__desktopSidebar")}, ${M("SettingsModalLayout.module__sidebarNav")} {
    background: linear-gradient(to top, transparent 0%, ${sideTop} 100%) !important; background-color: ${sideBottom} !important; border-right: 1px solid ${line}; }
${M("SettingsModalLayout.module__sidebarNavWrapper")}, ${M("SettingsModalLayout.module__desktopSidebarInner")} { background: transparent !important; }
${M("SettingsModalLayout.module__desktopContent")}, ${M("SettingsModalLayout.module__desktopContentCard")}, ${M("SettingsModalLayout.module__desktopScroll")} { ${grad(30, mainTop, mainBottom)} border-radius: 0 !important; }
${M("SettingsModalLayout.module__closeButton")} { ${grad(10, white[0][0], white[0][1])} ${btnOutline} border-radius: 50% !important; color: #000 !important; }
${M("SettingsModalLayout.module__sidebarCategoryTitle")} { color: hsl(218, 5%, 47%) !important; }
${M("SettingsModalLayout.module__sidebarItemDanger")}:hover { ${grad(10, red[0][0], red[0][1])} color: #fff !important; }
/* Radio options (his "Input Mode" cells) */
${M("RadioGroup.module__radioGroupOption")} { ${cell} box-shadow: 0 0 3px 3px rgba(0,0,0,0.3) !important; }
${M("RadioGroup.module__radioGroupOption")}[data-checked], ${M("RadioGroup.module__radioGroupOption")}[aria-checked="true"] { background: linear-gradient(to top, transparent 10%, ${bTop} 100%) !important; background-color: ${bBot} !important; color: #fff !important; }

/* ---------- Switches, checkboxes, sliders ---------- */
${M("FormSwitch.module__switchRoot")} {
    width: 40px !important; height: 24px !important; background: url(${SWITCH_OFF}) center / 100% 100% no-repeat !important; background-color: transparent !important;
    border: none !important; box-shadow: none !important; border-radius: 999px !important; transition: all .2s ease-out !important; }
${M("FormSwitch.module__switchRoot")}[data-state="checked"] { background-image: url(${SWITCH_ON}) !important; }
${M("FormSwitch.module__switchThumb")} {
    background: linear-gradient(to top, transparent 10%, rgb(229,229,228) 100%) !important; background-color: rgb(169,166,160) !important;
    box-shadow: 0 0 0 1px rgba(0,0,0,0.6) !important; border: 1px solid rgba(230,230,230,0.6) !important; border-radius: 50% !important; width: 18px !important; height: 18px !important; }
${M("Checkbox.module__box")}, ${M("Checkbox.module__checkboxIndicator")}, ${M("ContextMenu.module__checkboxIndicator")}, ${M("RadioGroup.module__outerRadioBase")} {
    background: linear-gradient(to top, transparent 8%, rgb(53,55,57) 100%) !important; background-color: rgb(84,87,93) !important;
    border: 1px solid rgba(230,230,230,0.4) !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.6) !important; transition: none !important; }
${M("Checkbox.module__checked")} ${M("Checkbox.module__box")}, ${M("Checkbox.module__box")}${M("Checkbox.module__checked")}, ${M("ContextMenu.module__checkboxChecked")} ${M("ContextMenu.module__checkboxIndicator")} {
    background: url(${CHECK}) center / cover no-repeat !important; border: 1px solid rgba(230,230,230,0.6) !important; }
${M("Checkbox.module__checked")} ${M("Checkbox.module__checkIcon")} { opacity: 0 !important; }
${M("RadioGroup.module__outerRadioFill")} { background: linear-gradient(to top, transparent 10%, rgb(21,22,56) 100%) !important; background-color: rgb(58,78,145) !important; }
${M("Slider.module__track")} { background: rgba(20,20,20,0.8) !important; box-shadow: inset 0 0 2px 1px rgba(0,0,0,0.8), 0 0 0 1px rgba(230,230,230,0.3) !important; border-radius: 3px !important; }
${M("Slider.module__barFill")} { background: linear-gradient(to top, transparent 10%, ${bTop} 100%) !important; background-color: ${bBot} !important; }
${M("Slider.module__grabber")} {
    background: linear-gradient(to top, transparent 10%, rgb(234,234,234) 100%) !important; background-color: rgb(155,155,155) !important;
    border: 1px solid rgba(230,230,230,0.6) !important; box-shadow: 0 0 2px 2px rgba(0,0,0,0.5) !important; border-radius: 2px !important; }

/* ---------- Keybind keys ---------- */
${M("KeybindHint.module__key")} { background: url(${KEY}) !important; border: 1px solid rgb(114,114,114) !important; border-radius: 4px !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.6), 0 1px 2px 1px rgba(0,0,0,0.6) !important; color: #fff !important; }
${M("KeybindHint.module__key")}:active { background: url(${KEY_DOWN}) !important; box-shadow: inset 0 0 0 1px rgba(0,0,0,0.6) !important; }

/* ---------- Avatars ---------- */
${o.squareAvatars ? `${M("Message.module__messageAvatar")} img, ${M("Message.module__messageAvatar")} { border-radius: 3px !important; }
${M("Message.module__messageAvatar")} { box-shadow: 0 0 0 2px rgba(230,230,230,0.6), 0 0 4px 4px rgba(0,0,0,0.5) !important; border: 1px solid rgba(0,0,0,0.4); }
${M("BaseAvatar.module__image")}, ${M("BaseAvatar.module__container")} img { border-radius: 2px !important; }
${M("UserProfilePopout.module__profilePopoutCard")} ${M("ProfileCardBanner.module__avatarButton")} { border-radius: 3px !important; box-shadow: 0 0 0 3px rgba(230,230,230,0.6), 0 0 4px 4px rgba(0,0,0,0.6) !important; }
img[src*="/avatars/"] { border-radius: 3px !important; }
` : ""}
`;
}

export const skeuo: Theme = {
    id: "skeuo",
    name: "SkeuoFlux",
    author: "Potatoes9411",
    description: "Skeuomorphic dark look: brushed gradients, bevelled glossy buttons, gold mention plates, sunken inputs and glossy switches.",
    css,
    options: options as any,
    presets,
};
