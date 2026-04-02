import { Component, OnInit, ViewEncapsulation, ElementRef } from '@angular/core';
import license from '../license-key.js';
import * as UIExtension from '@foxitsoftware/foxit-pdf-sdk-for-web-library';
import { fromEvent, switchMap, map, firstValueFrom, from, catchError, of, tap } from 'rxjs';


@Component({
    selector: 'app-foxitpdfviewer',
    template: `
    <button (click)="enableEraser()">Eraser</button>
    <div style="display: flex">
      <div style="width: 300px; height: 100%">Panel</div>
    <div id="container" style="height: 100vh; width: 500px; overflow: scroll"></div>
    </div>
`,
    styleUrls: ['./pdfviewer.component.css'],
    encapsulation: ViewEncapsulation.None,
    standalone: false
})
export class PDFViewerComponent implements OnInit {

  pdfui: any;
  constructor(
    private element: ElementRef
  ) { }

  async enableEraser() {
    (await this.pdfui.getPDFViewer()).setEraserSize(20);
    (await this.pdfui.getPDFViewer()).getStateHandlerManager().switchTo(UIExtension.PDFViewCtrl.constants.STATE_HANDLER_NAMES.STATE_HANDLER_ERASER, {})
  }

  ngOnInit() {
    const CustomAppearance = UIExtension.appearances.Appearance.extend({
      getLayoutTemplate: () => {
        // return content.createEmbeddedView();
        const test = this.element.nativeElement.querySelector('#layout-template');
        console.log(test);
        return `

        <webpdf>
            <div name="toolbar" style="display: flex; flex-direction: row; padding: 6px;">
                <open-localfile-button></open-localfile-button>
                <download-file-button></download-file-button>
            </div>
            <div class="fv__ui-body">
                <viewer @touch-to-scroll></viewer>
            </div>
        </webpdf>
`
      },
      getDefaultFragments: function () {
        return [{
          target: 'toolbar',
          action: 'append',
          template: `<test-web-component></test-web-component>`
        },
        ];
      },
      beforeMounted: function (root) {
        this.toolbarComponent = root.getComponentByName('toolbar')
      },
      disableAll: function () {
        this.toolbarComponent.disable();
      },
      enableAll: function () {
        this.toolbarComponent.enable();
      }
    });
      this.pdfui = new UIExtension.PDFUI({
        viewerOptions: {
          libPath: '/foxit-lib',
          jr: {
            ...license,
            fontPath: location.origin + '/assets/external/brotli/'
          },
        },
        appearance: CustomAppearance,
        renderTo: '#container',
        addons: UIExtension.PDFViewCtrl.DeviceInfo.isMobile ?
          '/foxit-lib/uix-addons/allInOne.mobile.js' :
          '/foxit-lib/uix-addons/allInOne.js'
      });


    fromEvent<PointerEvent>(this.element.nativeElement, 'click')
              .pipe(
                  switchMap((event: PointerEvent) =>
                    from(
                        this.pdfui.getPDFViewer().then(viewer => {
                          const doc = viewer.getCurrentPDFDoc();
                          if (!doc) return;

                          return viewer.convertClientCoordToPDFCoord({
                              clientX: event.clientX,
                              clientY: event.clientY,
                          }).then(pdfCoords => {
//                               console.log('pdfCoords:', pdfCoords);
                              if (!pdfCoords) return;

                              return doc.getPageByIndex(pdfCoords.index).then(page => {
                                if (!page) return;

                                const scale = pdfCoords.scale; // scale comes from convertClientCoordToPDFCoord result
                                const matrix = page.getDeviceMatrix();
                                matrix.scale(scale, scale);

                                const matrixArray = [matrix.a, matrix.b, matrix.c, matrix.d, matrix.e, matrix.f];

                                return page.getAnnotObjectNumAtDevicePoint(
                                    [event.clientX, event.clientY],
                                    30,
                                    matrixArray,
                                ).then(annotObjNum => {
                                    console.log('found annotation', annotObjNum);
                                });
                              });
                          });
                        })
                    )
                  )
              )
              .subscribe();
  }

}
